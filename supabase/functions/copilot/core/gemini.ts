// Thin Gemini REST client with model fallback. Model names are ENV-configured because they change often:
// copy the exact model ID from Google AI Studio's model list. Never hard-code a model you have not verified.
export class GeminiError extends Error {
  constructor(public kind: "rate_limit" | "unavailable" | "bad_request" | "blocked" | "config", public status: number, message: string) { super(message); }
}
export interface GeminiBody { contents: unknown[]; systemInstruction?: unknown; tools?: unknown[]; toolConfig?: unknown; generationConfig?: Record<string, unknown> }
export type FetchFn = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<any>; text(): Promise<string> }>;

export async function callGemini(opts: { apiKey: string; model: string; fallbackModel?: string; body: GeminiBody; fetchFn?: FetchFn; deadline?: number }): Promise<{ response: any; modelUsed: string }> {
  const f: FetchFn = opts.fetchFn ?? (fetch as unknown as FetchFn);
  if (!opts.apiKey.trim()) throw new GeminiError("config", 500, "GEMINI_API_KEY is not set.");
  const primary = opts.model.trim().replace(/^models\//, "");
  const fallback = opts.fallbackModel?.trim().replace(/^models\//, "");
  if (!primary) throw new GeminiError("config", 500, "GEMINI_MODEL is not set. Copy a model ID from Google AI Studio.");
  const tryModel = async (model: string) => {
    const remaining = (opts.deadline ?? (Date.now() + 25_000)) - Date.now();
    if (remaining <= 0) throw new GeminiError("unavailable", 504, "Request deadline exceeded.");
    let res: Awaited<ReturnType<FetchFn>>;
    try {
      res = await f(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": opts.apiKey.trim() },
        body: JSON.stringify(opts.body),
        signal: AbortSignal.timeout(Math.min(25_000, remaining)),
      });
      if (res.ok) return await res.json();
    } catch (error) {
      const timedOut = error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name);
      throw new GeminiError("unavailable", timedOut ? 504 : 502, "The model connection failed or timed out.");
    }
    const txt = "The Gemini provider returned HTTP " + res.status;
    if (res.status === 429) throw new GeminiError("rate_limit", 429, txt);
    if (res.status === 408 || res.status >= 500) throw new GeminiError("unavailable", res.status, txt);
    if ([401, 403, 404].includes(res.status)) throw new GeminiError("config", res.status, "Check the configured Gemini key and model ID.");
    throw new GeminiError("bad_request", res.status, txt);
  };
  const models = [primary, ...(fallback && fallback !== primary ? [fallback] : [])];
  let last: unknown;
  for (const m of models) {
    try { return { response: await tryModel(m), modelUsed: m }; }
    catch (e) { last = e; if (!(e instanceof GeminiError) || e.kind === "bad_request" || e.kind === "config") throw e; /* rate limit / unavailable: try next model */ }
  }
  throw last;
}

export function friendlyGeminiError(e: unknown): string {
  if (e instanceof GeminiError) {
    if (e.kind === "rate_limit") return "Gemini is rate-limited for this project. Retry later. The dashboard remains available.";
    if (e.kind === "unavailable") return "The Gemini service is temporarily unavailable. Please retry in a moment.";
    if (e.kind === "config") return `The copilot is not configured: ${e.message}`;
    return "The model rejected the request. Try rephrasing, or start a new conversation.";
  }
  return "Something went wrong while answering. Please try again.";
}
