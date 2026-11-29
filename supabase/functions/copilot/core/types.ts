export type Mode = "historical" | "planning" | "compare";

export interface DbResult<T = any> { data: T; error: { message: string } | null }

/** Minimal database surface the tools need. Implemented over supabase-js in index.ts, and by a fake in tests. */
export interface Db {
  rpc(fn: string, args?: Record<string, unknown>): Promise<DbResult>;
  select(table: string, opts?: { filters?: Record<string, unknown>; order?: { column: string; ascending?: boolean }; limit?: number }): Promise<DbResult<any[]>>;
  insert(table: string, row: Record<string, unknown>): Promise<DbResult>;
  update(table: string, match: Record<string, unknown>, patch: Record<string, unknown>): Promise<DbResult>;
}

export interface ToolContext { db: Db; userId: string | null; mode: Mode; defaultAsOf: string }

export interface ToolDef {
  name: string;
  description: string;
  /** OpenAPI-style schema, as Gemini function declarations expect. */
  parameters: { type: "object"; properties: Record<string, unknown>; required?: string[] };
  modes: Mode[];
  isWrite?: boolean;
  run(args: Record<string, any>, ctx: ToolContext): Promise<unknown>;
}

export interface Proposal { proposal_id: string; tool: string; summary: string; args: Record<string, unknown> }
export interface TraceEntry { tool: string; args: unknown; ok: boolean; error?: string }
