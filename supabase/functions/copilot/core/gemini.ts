// Thin Gemini REST client with model fallback. Model names are ENV-configured because they change often:
// copy the exact model ID from Google AI Studio's model list. Never hard-code a model you have not verified.
export class GeminiError extends Error {
  constructor(public kind: "rate_limit" | "unavailable" | "bad_request" | "blocked" | "config", public status: number, message: string) { super(message); }
}
export interface GeminiBody { contents: unknown[]; systemInstruction?: unknown; tools?: unknown[]; toolConfig?: unknown; generationConfig?: Record<string, unknown> }
export type FetchFn = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<any>; text(): Promise<string> }>;

export async function callGemini(opts: { apiKey: string; model: string; fallbackModel?: string; body: GeminiBody; fetchFn?: FetchFn }): Promise<{ response: any; modelUsed: string }> {
  const f: FetchFn = opts.fetchFn ?? (fetch as unknown as FetchFn);
  if (!opts.apiKey) throw new GeminiError("config", 500, "GEMINI_API_KEY is not set.");
  if (!opts.model) throw new GeminiError("config", 500, "GEMINI_MODEL is not set. Copy a model ID from Google AI Studio.");
  const tryModel = async (model: string) => {
    const res = await f(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": opts.apiKey }, body: JSON.stringify(opts.body) });
    if (res.ok) return await res.json();
    const txt = (await res.text()).slice(0, 400);
    if (res.status === 429) throw new GeminiError("rate_limit", 429, txt);
    if (res.status >= 500) throw new GeminiError("unavailable", res.status, txt);
    throw new GeminiError("bad_request", res.status, txt);
  };
  const models = [opts.model, ...(opts.fallbackModel && opts.fallbackModel !== opts.model ? [opts.fallbackModel] : [])];
  let last: unknown;
  for (const m of models) {
    try { return { response: await tryModel(m), modelUsed: m }; }
    catch (e) { last = e; if (!(e instanceof GeminiError) || e.kind === "bad_request" || e.kind === "config") throw e; /* rate limit / unavailable: try next model */ }
  }
  throw last;
}

export function friendlyGeminiError(e: unknown): string {
  if (e instanceof GeminiError) {
    if (e.kind === "rate_limit") return "The free Gemini quota is used up for now. Wait a minute and retry, or paste your own free Gemini key in Settings. The dashboard itself is unaffected.";
    if (e.kind === "unavailable") return "The Gemini service is temporarily unavailable. Please retry in a moment.";
    if (e.kind === "config") return `The copilot is not configured: ${e.message}`;
    return "The model rejected the request. Try rephrasing, or start a new conversation.";
  }
  return "Something went wrong while answering. Please try again.";
}
