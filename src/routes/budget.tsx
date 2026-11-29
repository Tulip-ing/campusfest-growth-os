import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useState } from "react";
import { HistoricalEmptyState } from "@/components/growth-os/historical-empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { PLANNING_ASSUMPTIONS } from "@/lib/growth-os/constants";
import { computeScenarioProjection, formatInr, formatNumber } from "@/lib/growth-os/metrics";
import { useGrowthOs } from "@/lib/growth-os/store";

export const Route = createFileRoute("/budget")({
  head: () => ({
    meta: [
      { title: "Budget & Scenario Planner — CampusFest Growth OS" },
      {
        name: "description",
        content: "Interactive INR 300,000 budget allocation and conditional attendance scenario planner.",
      },
      { property: "og:title", content: "Budget & Scenario Planner — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "Interactive INR 300,000 budget allocation and conditional attendance scenario planner.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BudgetScenarioPage,
});

function BudgetScenarioPage() {
  const { mode, campaigns, planningStatus } = useGrowthOs();
  const [selection, setActiveIds] = useState<Set<string> | null>(null);
  const activeIds = selection ?? new Set(campaigns.map((campaign) => campaign.id));
  const [realizationPct, setRealizationPct] = useState<number>(100);
  const [reserveInr, setReserveInr] = useState<number>(PLANNING_ASSUMPTIONS.reserveInr);

  if (mode === "historical_2025") {
    return <HistoricalEmptyState sectionName="Budget & Scenario Planner" />;
  }

  if (planningStatus) return <p role="status">{planningStatus}</p>;
  const projection = computeScenarioProjection(
    PLANNING_ASSUMPTIONS,
    campaigns,
    activeIds,
    realizationPct,
    reserveInr,
  );

  const budgetPct = Math.min(
    100,
    Math.round((projection.totalCommittedInr / PLANNING_ASSUMPTIONS.totalBudgetInr) * 100),
  );

  const toggleCampaign = (id: string) => {
    setActiveIds((prev) => {
      const next = new Set(prev ?? activeIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetScenario = () => {
    setActiveIds(new Set(campaigns.map((c) => c.id)));
    setRealizationPct(100);
    setReserveInr(PLANNING_ASSUMPTIONS.reserveInr);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            Interactive Assumptions Simulator
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
            Budget & Scenario Planner
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={resetScenario}>
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Reset Full Plan
        </Button>
      </div>

      <Alert className="border-gold/40 bg-gold-muted/60">
        <AlertTriangle className="h-4 w-4 text-gold" />
        <AlertTitle className="text-sm font-semibold">Budget & Attribution Caution</AlertTitle>
        <AlertDescription className="text-xs leading-relaxed text-foreground/85">
          {PLANNING_ASSUMPTIONS.budgetCaution} {PLANNING_ASSUMPTIONS.upliftCaution}
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Scenario Controls</CardTitle>
            <CardDescription>
              Toggle initiatives and adjust conditional uplift realization (0â€“100%)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              {campaigns.map((c) => {
                const checked = activeIds.has(c.id);
                return (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-md border p-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleCampaign(c.id)}
                        className="mt-0.5"
                      />
                      <div>
                        <div className="text-sm font-medium">{c.name}</div>
                        <div className="text-xs text-muted-foreground">
                          RICE {c.riceScore} Â· Gate {c.gateWeek}
                          {c.conditionalNote ? ` Â· ${c.conditionalNote}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs tabular-nums">
                      <div className="font-medium">{formatInr(c.allocationInr)}</div>
                      <div className="text-muted-foreground">+{c.netIncrementalAttendance} seats</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="space-y-2 border-t pt-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Conditional Uplift Realization</Label>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {realizationPct}%
                </span>
              </div>
              <Slider
                value={[realizationPct]}
                min={0}
                max={100}
                step={5}
                onValueChange={(v) => setRealizationPct(v[0] ?? 0)}
              />
              <p className="text-xs text-muted-foreground">
                Scales the selected campaigns&rsquo; conditional upside once against the 4,000 base
                (never double-counted).
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Contingency Reserve</Label>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatInr(reserveInr)}
                </span>
              </div>
              <Slider
                value={[reserveInr]}
                min={0}
                max={80000}
                step={5000}
                onValueChange={(v) => setReserveInr(v[0] ?? 0)}
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Budget Envelope</CardTitle>
              <CardDescription>
                Cap: {formatInr(PLANNING_ASSUMPTIONS.totalBudgetInr)} total marketing plan
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-2xl font-semibold">
                  {formatInr(projection.totalCommittedInr)}
                </span>
                <Badge variant={projection.overBudget ? "destructive" : "secondary"}>
                  {projection.overBudget
                    ? `Over by ${formatInr(Math.abs(projection.budgetVarianceInr))}`
                    : `${formatInr(projection.budgetVarianceInr)} unallocated`}
                </Badge>
              </div>
              <Progress value={budgetPct} />
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div>Campaigns: {formatInr(projection.allocatedInr)}</div>
                <div className="text-right">Reserve: {formatInr(projection.reserveInr)}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Projected Attendance & Venue Check</CardTitle>
              <CardDescription>Base 4,000 + conditional uplift at {realizationPct}%</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="font-mono text-3xl font-semibold tabular-nums">
                {formatNumber(projection.projectedAttendance)}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  (+{formatNumber(projection.conditionalUpliftAtRealization)} conditional)
                </span>
              </div>
              <div className="space-y-1.5 rounded-md bg-muted/50 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Peak single-day venue (3,500)</span>
                  <span className="font-medium">
                    {projection.exceedsPeakSingleDay
                      ? "Requires 2-day turnover"
                      : "Within peak cap"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">2-day est. max (7,000)</span>
                  <span className="font-medium">
                    {projection.exceedsTwoDayMax ? "Exceeds 2-day max" : "Within 2-day max"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Implied Reach / Regs</span>
                  <span className="font-mono tabular-nums">
                    {formatNumber(projection.estimatedReach)} /{" "}
                    {formatNumber(projection.estimatedRegistrations)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
