import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;
let signingIn: Promise<Session> | undefined;

export function getSupabase() {
  if (typeof window === "undefined") throw new Error("CampusFest data loads in the browser.");
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_ANON_KEY"];
  if (!url || !key) throw new Error("The Supabase connection is not configured.");
  if (/^sb_secret_/.test(key)) throw new Error("Use a Supabase publishable key in the browser.");
  return client ??= createClient(url, key);
}

export function ensureSession(): Promise<Session> {
  if (!signingIn) {
    signingIn = (async () => {
      const { auth } = getSupabase();
      const existing = await auth.getSession();
      if (existing.error) throw existing.error;
      if (existing.data.session) return existing.data.session;
      const created = await auth.signInAnonymously();
      if (created.error || !created.data.session) throw created.error ?? new Error("Sign-in failed.");
      return created.data.session;
    })().finally(() => { signingIn = undefined; });
  }
  return signingIn;
}
