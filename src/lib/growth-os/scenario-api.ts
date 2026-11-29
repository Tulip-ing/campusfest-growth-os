import { useEffect, useState } from "react";
import { getSupabase } from "./supabase";

interface Scenario {
  scenario: string;
  unique_reach: number;
  registrations: number;
  attendees: number;
}
interface Evidence { check_key: string; label: string; severity: string; note: string | null }

export function useScenarioEvidence(enabled: boolean) {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [status, setStatus] = useState("Loading scenario data…");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function load() {
      const db = getSupabase();
      const [scenarioResult, evidenceResult] = await Promise.all([
        db.from("plan_funnel_scenarios").select("scenario,unique_reach,registrations,attendees"),
        db.rpc("api_plan_vs_history"),
      ]);
      if (scenarioResult.error) throw new Error(scenarioResult.error.message);
      if (!active) return;
      setScenarios(scenarioResult.data as Scenario[]);
      setEvidence((evidenceResult.data ?? []) as Evidence[]);
      setStatus(evidenceResult.error ? "Historical comparison unavailable." : "");
    }
    void load().catch((error: Error) => { if (active) setStatus(error.message); });
    return () => { active = false; };
  }, [enabled]);
  return { base: scenarios.find((row) => row.scenario === "Base"), stretch: scenarios.find((row) => row.scenario === "Stretch"), evidence, status };
}
