import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ensureSession, getSupabase } from "@/lib/growth-os/supabase";
import { evaluateExperiment, type Observation } from "../../../supabase/functions/copilot/core/experiments";

const metrics = {
  exp_group: [["eligible_test_sample", "Eligible test sample"], ["eligible_control_sample", "Eligible control sample"], ["relative_lift_pct", "Booking lift (%)"], ["cost_per_incremental_unit_inr", "Cost per extra seat (₹)"]],
  exp_showdown: [["teams", "Eligible teams"], ["finalist_confirmation_pct", "Finalists confirmed (%)"]],
  exp_star: [["rsvp_uplift_pct", "RSVP lift (%)"], ["sponsor_approved", "Sponsor coverage", "boolean"], ["external_entry_approved", "External entry", "boolean"]],
  exp_school: [["teacher_seats", "Teacher-confirmed seats"], ["consent_approved", "Consent", "boolean"], ["transport_approved", "Transport", "boolean"], ["safeguarding_approved", "Safeguarding", "boolean"]],
  exp_comedy: [["confirmed_rsvps", "Confirmed RSVPs"], ["cost_per_incremental_unit_inr", "Cost per RSVP (₹)"]],
} as const;

type ExperimentId = keyof typeof metrics;
type SavedObservation = Observation & { experiment_id: ExperimentId };
export const experimentIds: ExperimentId[] = ["exp_group", "exp_showdown", "exp_star", "exp_school", "exp_comedy"];

export function useObservations(enabled: boolean) {
  const [rows, setRows] = useState<SavedObservation[]>([]);
  const [status, setStatus] = useState("Loading observations…");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    async function fetchRows() {
      await ensureSession();
      const { data, error } = await getSupabase().from("plan_experiment_observations").select("*")
        .order("observed_at", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      if (live) { setRows(data as SavedObservation[]); setStatus(""); }
    }
    void fetchRows().catch((error: { message?: string }) => { if (live) setStatus(error.message ?? "Observations unavailable."); });
    return () => { live = false; };
  }, [revision, enabled]);

  const latest = (id: ExperimentId) => rows.find((row) => row.experiment_id === id && row.data_class === "observed")
    ?? rows.find((row) => row.experiment_id === id);
  const evaluation = (id: ExperimentId) => evaluateExperiment(id, latest(id));
  return { status, count: experimentIds.filter((id) => latest(id)).length, evaluation, refresh: () => setRevision((n) => n + 1) };
}

export function ObservationForm({ onSaved }: { onSaved: () => void }) {
  const [id, setId] = useState<ExperimentId>("exp_group");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const row: Record<string, unknown> = { experiment_id: id, observed_at: form.get("observed_at"), data_class: form.get("data_class") };
    for (const [key,, kind] of metrics[id]) {
      const value = form.get(key);
      if (value !== "" && value !== null) row[key] = kind === "boolean" ? value === "yes" : Number(value);
    }
    if (Object.keys(row).length === 3) { setMessage("Enter at least one measured value."); return; }
    setBusy(true);
    setMessage("");
    try {
      await ensureSession();
      const { error } = await getSupabase().from("plan_experiment_observations").insert(row);
      if (error) throw error;
      setMessage("Observation saved.");
      onSaved();
    } catch (error) {
      setMessage((error as { message?: string }).message ?? "Could not save the observation.");
    } finally { setBusy(false); }
  }

  return (
    <form className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2" onSubmit={save}>
      <label className="text-sm">Experiment
        <select className="block h-9 w-full rounded border bg-background px-2" value={id} onChange={(event) => setId(event.target.value as ExperimentId)}>
          {experimentIds.map((key) => <option key={key} value={key}>{({ exp_group: "Group passes", exp_showdown: "Campus showdown", exp_star: "National star", exp_school: "School outreach", exp_comedy: "Comedy and food" })[key]}</option>)}
        </select>
      </label>
      <label className="text-sm">Observation date<Input type="date" name="observed_at" required /></label>
      <label className="text-sm">Provenance
        <select className="block h-9 w-full rounded border bg-background px-2" name="data_class"><option value="observed">WORKING · observed</option><option value="simulated_demo">SIMULATED</option></select>
      </label>
      {metrics[id].map(([key, label, kind]) => (
        <label key={key} className="text-sm">{label}
          {kind === "boolean" ?
            <select className="block h-9 w-full rounded border bg-background px-2" name={key}><option value="">Awaiting evidence</option><option value="yes">Yes</option><option value="no">No</option></select>
            : <Input name={key} type="number" step={key.includes("sample") || ["teams","teacher_seats","confirmed_rsvps"].includes(key) ? 1 : "any"} min={key.includes("lift") ? undefined : 0} />}
        </label>
      ))}
      <div className="flex items-center gap-3 sm:col-span-2"><Button disabled={busy}>Save observation</Button><p role="status" className="text-sm">{message}</p></div>
    </form>
  );
}
