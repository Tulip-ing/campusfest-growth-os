import type { ToolContext, Proposal, TraceEntry } from "./types.ts";
import { toolsForMode, declarations } from "./tools.ts";
import { limitsHint } from "./limits.ts";
import { systemPrompt } from "./prompt.ts";
import type { GeminiBody } from "./gemini.ts";

export interface ChatTurn { role: "user" | "model"; text: string }
export type CallModel = (body: GeminiBody) => Promise<{ response: any; modelUsed: string }>;
export interface AgentResult { text: string; proposals: Proposal[]; trace: TraceEntry[]; modelUsed: string | null; steps: number }
const MAX_STEPS = 6;

export async function runAgent(p: { history: ChatTurn[]; userText: string; ctx: ToolContext; callModel: CallModel; maxSteps?: number }): Promise<AgentResult> {
  const tools = toolsForMode(p.ctx.mode); const byName = new Map(tools.map(t => [t.name, t]));
  const hint = limitsHint(p.userText);
  const contents: any[] = p.history.map(h => ({ role: h.role, parts: [{ text: h.text }] }));
  contents.push({ role: "user", parts: [{ text: p.userText }, ...(hint ? [{ text: hint }] : [])] });
  const trace: TraceEntry[] = []; const proposals: Proposal[] = []; let modelUsed: string | null = null;
  const max = p.maxSteps ?? MAX_STEPS;

  for (let step = 1; step <= max; step++) {
    const { response, modelUsed: m } = await p.callModel({
      contents, systemInstruction: { parts: [{ text: systemPrompt(p.ctx.mode, p.ctx.defaultAsOf) }] },
      tools: declarations(p.ctx.mode), toolConfig: { functionCallingConfig: { mode: "AUTO" } }, generationConfig: { temperature: 0.2, maxOutputTokens: 1500 } });
    modelUsed = m;
    if (response?.promptFeedback?.blockReason) return { text: "I can't answer that one. Try rephrasing the question about the campaign data.", proposals, trace, modelUsed, steps: step };
    const content = response?.candidates?.[0]?.content;
    const parts: any[] = content?.parts ?? [];
    const calls = parts.filter(x => x.functionCall);
    if (!calls.length) {
      const text = parts.filter(x => typeof x.text === "string" && !x.thought).map(x => x.text).join("").trim();
      return { text: text || "I could not produce an answer from the data. Please rephrase the question.", proposals, trace, modelUsed, steps: step };
    }
    contents.push(content); // keep the model turn EXACTLY as returned (thought signatures must round-trip)
    const responses: any[] = [];
    for (const c of calls) { // same order as the calls, all responses in one user turn
      const name: string = c.functionCall.name; const args = c.functionCall.args ?? {};
      const tool = byName.get(name);
      let payload: unknown;
      if (!tool) { trace.push({ tool: name, args, ok: false, error: "unknown or not allowed in this mode" }); payload = { error: `Tool ${name} is not available in ${p.ctx.mode} mode.` }; }
      else {
        try { payload = await tool.run(args, p.ctx); trace.push({ tool: name, args, ok: true });
          if (tool.isWrite && (payload as any)?.proposal_id) proposals.push({ proposal_id: (payload as any).proposal_id, tool: name, summary: (payload as any).summary, args });
        } catch (e) { const msg = e instanceof Error ? e.message : String(e); trace.push({ tool: name, args, ok: false, error: msg }); payload = { error: msg }; }
      }
      responses.push({ functionResponse: { name, response: { result: payload } } });
    }
    contents.push({ role: "user", parts: responses });
  }
  return { text: "I reached my step limit before finishing. Here is what I checked: " + trace.map(t => t.tool).join(", ") + ". Please ask a narrower question.", proposals, trace, modelUsed, steps: max };
}
