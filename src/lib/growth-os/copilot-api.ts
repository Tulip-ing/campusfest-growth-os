import { ensureSession, getSupabase } from "./supabase";

export interface ChatTurn { role: "user" | "model"; text: string }
export interface Proposal { proposal_id: string; summary: string }
export interface Reply {
  text: string;
  proposals: Proposal[];
  trace: { tool: string; ok: boolean }[];
  limitations?: { topic: string; why: string; can_say_instead: string }[];
  fallback?: boolean;
}

export async function invokeCopilot<T>(body: object): Promise<T> {
  await ensureSession();
  const { data, error } = await getSupabase().functions.invoke("copilot", { body });
  if (error) throw new Error("The Copilot service is unavailable. The dashboard remains usable.");
  return data as T;
}
