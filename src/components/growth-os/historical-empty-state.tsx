import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { HISTORY_END, HISTORY_START, readHistoricalSnapshot } from "@/lib/growth-os/historical-api";
import { useGrowthOs } from "@/lib/growth-os/store";

type Snapshot = Awaited<ReturnType<typeof readHistoricalSnapshot>>;
type Result = { snapshot: Snapshot; date: string } | { error: string; date: string };
const number = new Intl.NumberFormat("en-IN");
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const money = (value: number | null) => value === null ? "Unavailable" : rupees.format(value);

export function HistoricalEmptyState({ sectionName }: { sectionName: string }) {
  const { setMode } = useGrowthOs();
  const [asOf, setAsOf] = useState(HISTORY_END);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    let cancelled = false;
    readHistoricalSnapshot(asOf).then(
      (snapshot) => { if (!cancelled) setResult({ snapshot, date: asOf }); },
      (error: unknown) => {
        if (!cancelled) setResult({ date: asOf, error: error instanceof Error ? error.message : "The aggregate service is unavailable." });
      },
    );
    return () => { cancelled = true; };
  }, [asOf, revision]);

  const current = result?.date === asOf ? result : undefined;
  const snapshot = current && "snapshot" in current ? current.snapshot : undefined;
  const summary = snapshot?.imported ? snapshot.summary : undefined;
  const operationsOnly = sectionName === "Experiment Decision Center";

  return (
    <Card>
      <CardHeader>
        <div><Badge variant="outline">SOURCE</Badge></div>
        <CardTitle>{sectionName}</CardTitle>
        <CardDescription>CampusFest 2025 · Fictional historical dataset · End of day in Asia/Kolkata</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {operationsOnly ? (
          <p className="text-sm text-muted-foreground">Experiment observations belong to the New Delhi planning workspace.</p>
        ) : (
          <>
            <label className="block max-w-xs text-sm font-medium">
              As-of date
              <Input className="mt-2" type="date" min={HISTORY_START} max={HISTORY_END} value={asOf}
                onChange={(event) => { const date = event.target.value; if (date >= HISTORY_START && date <= HISTORY_END) setAsOf(date); }} />
            </label>
            {!current && <p role="status">Loading historical aggregates…</p>}
            {current && "error" in current && (
              <div role="alert" className="space-y-2">
                <p>{current.error}</p>
                <Button variant="outline" onClick={() => { setResult(undefined); setRevision((n) => n + 1); }}>Retry</Button>
              </div>
            )}
            {snapshot && !snapshot.imported && <p role="status">Awaiting verified historical import.</p>}
            {summary && snapshot && (
              <>
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["External people", number.format(summary.external_identified)],
                    ["Attributed leads", number.format(summary.campaign_attributed_identified)],
                    ["External registrants", number.format(summary.unique_external_registrants)],
                    ["Verified attendees", number.format(summary.verified_external_attendees)],
                    ["Marketing spend", money(summary.historical_spend_inr)],
                    ["Cost per attendee · DERIVED", money(summary.spend_per_verified_attendee_inr)],
                  ].map(([label, value]) => (
                    <div className="rounded-lg border p-3" key={label}>
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="text-xl font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
                {snapshot.target && <p className="text-sm">{snapshot.target.target_version} · Attendance target {number.format(snapshot.target.visitors_goal)}</p>}
                {sectionName === "Funnel & Audience Analytics" && (
                  <div className="space-y-3">
                    <ul className="text-sm">{snapshot.days.map((day) => <li key={day.day}>{day.day} · {number.format(day.distinct_verified_external)} verified attendees</li>)}</ul>
                    {snapshot.daily.length > 0 && <div className="h-64" aria-label="Cumulative identified people and registrations">
                      <ResponsiveContainer><LineChart data={snapshot.daily}>
                        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" minTickGap={30} /><YAxis /><Tooltip /><Legend />
                        <Line dataKey="cum_identified" name="Identified" stroke="#243e64" dot={false} />
                        <Line dataKey="cum_registered" name="Registrations" stroke="#ba892c" dot={false} />
                      </LineChart></ResponsiveContainer>
                    </div>}
                  </div>
                )}
                <Table>
                  <TableHeader><TableRow>{["Campaign", "Identified", "Registered", "Attended", "Spend"].map((label) => <TableHead key={label}>{label}</TableHead>)}</TableRow></TableHeader>
                  <TableBody>{snapshot.campaigns.map((row) => (
                    <TableRow key={row.campaign_id}><TableCell>{row.campaign_name}</TableCell><TableCell>{row.identified}</TableCell><TableCell>{row.registered}</TableCell><TableCell>{row.attended}</TableCell><TableCell>{money(row.spend_inr)}</TableCell></TableRow>
                  ))}</TableBody>
                </Table>
                <p className="text-xs text-muted-foreground">Campaign figures use first-touch attribution. Daily admissions overlap and cannot establish concurrent occupancy.</p>
              </>
            )}
          </>
        )}
        <Button variant="outline" onClick={() => setMode("planning_delhi")}>Switch to New Delhi Planning</Button>
      </CardContent>
    </Card>
  );
}
