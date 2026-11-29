// Supabase Edge Function: copilot. Deploy with: supabase functions deploy copilot
// Secrets (supabase secrets set ...): GEMINI_API_KEY, GEMINI_MODEL, optional GEMINI_FALLBACK_MODEL
// SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are injected by Supabase automatically.
import { createClient } from "npm:@supabase/supabase-js@2";
import { runAgent, type ChatTurn } from "./core/agent.ts";
import { callGemini, friendlyGeminiError, GeminiError } from "./core/gemini.ts";
import { matchLimits } from "./core/limits.ts";
import { DATA_END } from "./core/tools.ts";
import type { Db, Mode } from "./core/types.ts";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "content-type": "application/json" } });

function makeDb(c: any): Db {
  return {
    async rpc(fn, args) { const r = await c.rpc(fn, args ?? {}); return { data: r.data, error: r.error ? { message: r.error.message } : null }; },
    async select(table, opts) { let q = c.from(table).select("*"); for (const [k, v] of Object.entries(opts?.filters ?? {})) q = q.eq(k, v as never);
      if (opts?.order) q = q.order(opts.order.column, { ascending: opts.order.ascending ?? true }); if (opts?.limit) q = q.limit(opts.limit);
      const r = await q; return { data: r.data ?? [], error: r.error ? { message: r.error.message } : null }; },
    async insert(table, row) { const r = await c.from(table).insert(row).select().single(); return { data: r.data, error: r.error ? { message: r.error.message } : null }; },
    async update(table, match, patch) { let q = c.from(table).update(patch); for (const [k, v] of Object.entries(match)) q = q.eq(k, v as never); const r = await q.select(); return { data: r.data ?? [], error: r.error ? { message: r.error.message } : null }; },
  };
}
const hits = new Map<string, number[]>(); // per-instance soft rate limit: 20 requests / minute / user
const limited = (id: string) => { const now = Date.now(); const a = (hits.get(id) ?? []).filter(t => now - t < 60_000); a.push(now); hits.set(id, a); return a.length > 20; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!, service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: u } = await userClient.auth.getUser();
    const userId = u?.user?.id ?? null;
    if (!userId) return json({ error: "Sign in first (anonymous sign-in is fine)." }, 401);
    if (limited(userId)) return json({ error: "Too many requests. Please wait a moment." }, 429);
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const reader = makeDb(userClient);
    const writer = makeDb(admin);
    const db: Db = {
      ...reader,
      async select(table, options) {
        if (table !== "plan_campaigns") return reader.select(table, options);
        const result = await reader.rpc("api_session_campaigns");
        return { ...result, data: (result.data ?? []).filter((row: Record<string, unknown>) =>
          Object.entries(options?.filters ?? {}).every(([key, value]) => row[key] === value)) };
      },
      async insert(table, row) {
        if (table !== "copilot_proposals") return { data: null, error: { message: "Direct writes are disabled." } };
        return writer.insert(table, { ...row, created_by: userId });
      },
    };
    const body = await req.json();

    if (body.action === "resolve") {
      if (typeof body.proposal_id !== "string") return json({ error: "proposal_id required" }, 400);
      if (typeof body.approve !== "boolean") return json({ error: "approve must be boolean" }, 400);
      const { data, error } = await admin.rpc("api_resolve_copilot_proposal", {
        p_id: body.proposal_id, p_user: userId, p_approve: body.approve,
      });
      return error ? json({ ok: false, status: "error", message: "The change could not be saved. Check the budget and try again." }) : json(data);
    }

    const mode: Mode = ["historical", "planning", "compare"].includes(body.mode) ? body.mode : "historical";
    const userText = String(body.message ?? "").trim();
    if (!userText || userText.length > 2000) return json({ error: "message is required (max 2000 characters)." }, 400);
    const history: ChatTurn[] = (Array.isArray(body.history) ? body.history : []).slice(-20)
      .filter((h: any) => (h?.role === "user" || h?.role === "model") && typeof h.text === "string").map((h: any) => ({ role: h.role, text: String(h.text).slice(0, 4000) }));
    const asOf = /^\d{4}-\d{2}-\d{2}$/.test(body.as_of ?? "") ? body.as_of : DATA_END;

    const apiKey = Deno.env.get("GEMINI_API_KEY") || "";
    const deadline = Date.now() + 55_000;
    const callModel = (b: any) => callGemini({ apiKey, model: Deno.env.get("GEMINI_MODEL") ?? "", fallbackModel: Deno.env.get("GEMINI_FALLBACK_MODEL") ?? undefined, body: b, deadline });
    const guard = matchLimits(userText).filter((limit) => mode !== "planning" || !["causality", "demographics", "unique_reach"].includes(limit.id));
    if (guard.length) return json({ text: "The available dataset cannot establish that result.", limitations: guard, proposals: [], trace: [], mode, as_of: asOf });
    try {
      const result = await runAgent({ history, userText, ctx: { db, userId, mode, defaultAsOf: asOf }, callModel });
      return json({ text: result.text, proposals: result.proposals, trace: result.trace, model: result.modelUsed, mode, as_of: asOf });
    } catch (error) {
      if (!(error instanceof GeminiError)) throw error;
      return json({ text: friendlyGeminiError(error) + " Use the historical dashboard or planning workspace for verified figures. No change was made.", proposals: [], trace: [], mode, as_of: asOf, fallback: true, provider_status: error.status, provider_error: error.kind });
    }
  } catch (e) {
    const status = e instanceof GeminiError ? (e.kind === "rate_limit" ? 429 : e.kind === "config" ? 500 : 502) : 500;
    return json({ error: friendlyGeminiError(e), detail: e instanceof GeminiError ? e.kind : "internal" }, status);
  }
});
