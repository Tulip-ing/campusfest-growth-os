import { useScenarioEvidence } from "@/lib/growth-os/scenario-api";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, ArrowUpRight, Building2, CalendarDays, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { HistoricalEmptyState } from "@/components/growth-os/historical-empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLANNING_ASSUMPTIONS } from "@/lib/growth-os/constants";
import { computeCampaignSummary, formatInr, formatNumber } from "@/lib/growth-os/metrics";
import { useGrowthOs } from "@/lib/growth-os/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Overview — CampusFest Growth OS" },
      {
        name: "description",
        content: "New Delhi CampusFest planning assumptions, budget cap, and conditional stretch upside.",
      },
      { property: "og:title", content: "Executive Overview — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "New Delhi CampusFest planning assumptions, budget cap, and conditional stretch upside.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExecutiveOverviewPage,
});

function ExecutiveOverviewPage() {
  const { mode, campaigns, planningStatus } = useGrowthOs();
  const scenario = useScenarioEvidence(mode === "planning_delhi");

  if (mode === "historical_2025") {
    return <HistoricalEmptyState sectionName="Executive Overview" />;
  }

  if (planningStatus) return <p role="status">{planningStatus}</p>;
  const summary = computeCampaignSummary(
    campaigns,
    PLANNING_ASSUMPTIONS.reserveInr,
    PLANNING_ASSUMPTIONS.totalBudgetInr,
  );

  const chartData = campaigns.map((c) => ({
    name: c.name.length > 18 ? `${c.name.slice(0, 17)}…` : c.name,
    fullName: c.name,
    uplift: c.netIncrementalAttendance,
    allocationK: Math.round(c.allocationInr / 1000),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            New Delhi Festival Planning Â· Assumptions Model
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            Executive Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{PLANNING_ASSUMPTIONS.marketingWeeks} Weeks Marketing</Badge>
          <Badge variant="secondary">{PLANNING_ASSUMPTIONS.festivalDays}-Day Festival</Badge>
          <Badge variant="outline" className="border-gold/40 bg-gold-muted text-foreground">
            Planning Assumptions Only
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Historical evidence check</CardTitle><CardDescription>DERIVED · Historical source vs New Delhi assumptions</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          {scenario.status && <p role="status" className="text-sm">{scenario.status}</p>}
          {scenario.evidence.map((entry) => (
            <div key={entry.check_key} className="text-sm"><strong>{entry.label}</strong><p className="text-muted-foreground">{entry.note}</p></div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Attendance Target</CardDescription>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {scenario.base ? formatNumber(scenario.base.attendees) : "Awaiting data"}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">base</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Stretch {scenario.stretch ? formatNumber(scenario.stretch.attendees) : "Awaiting data"} (+
              {formatNumber(summary.conditionalStretchUpside)} conditional upside)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Marketing Budget Cap</CardDescription>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {formatInr(PLANNING_ASSUMPTIONS.totalBudgetInr)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatInr(summary.totalCampaignAllocationInr)} campaigns +{" "}
              {formatInr(summary.reserveInr)} reserve
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Venue Capacity Ceiling</CardDescription>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {formatNumber(PLANNING_ASSUMPTIONS.peakVenueCapacity)}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">peak</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              2-day est. max {formatNumber(PLANNING_ASSUMPTIONS.twoDayMaxCapacity)} (subject to
              turnover)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Field & Org Capacity</CardDescription>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-semibold tabular-nums">
              {PLANNING_ASSUMPTIONS.ambassadors}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">ambassadors</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {PLANNING_ASSUMPTIONS.coreStaff} core staff Â· {PLANNING_ASSUMPTIONS.institutionsLabel}{" "}
              institutions
            </p>
          </CardContent>
        </Card>
      </div>

      <Alert className="border-gold/40 bg-gold-muted/60">
        <AlertTriangle className="h-4 w-4 text-gold" />
        <AlertTitle className="text-sm font-semibold text-foreground">
          Planning Assumption Guardrails
        </AlertTitle>
        <AlertDescription className="mt-1 space-y-1 text-xs leading-relaxed text-foreground/85">
          <p>{PLANNING_ASSUMPTIONS.upliftCaution}</p>
          <p>{PLANNING_ASSUMPTIONS.budgetCaution}</p>
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">
                Conditional Stretch Upside by Campaign
              </CardTitle>
              <CardDescription>
                Net incremental attendance (+{formatNumber(summary.conditionalStretchUpside)} total
                only if all five initiatives succeed)
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/campaigns">
                Manage Campaigns <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: number) => [`+${formatNumber(value)} attendees`, "Conditional Uplift"]}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullName ?? ""
                    }
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-card)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="uplift" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Navigation</CardTitle>
            <CardDescription>Explore planning modules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              { to: "/analytics" as const, label: "Funnel & Audience", desc: "Base vs stretch funnel & 5 segments" },
              { to: "/experiments" as const, label: "Experiment Center", desc: "W2, W3 & W6 configured gate rules" },
              { to: "/budget" as const, label: "Budget & Scenarios", desc: "Interactive INR 300k allocation simulator" },
              { to: "/tasks" as const, label: "Task Manager", desc: "Local execution tracker (DB pending)" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between rounded-md border p-3 transition-colors hover:bg-muted/60"
              >
                <div>
                  <div className="text-sm font-medium text-foreground">{item.label}</div>
                  <div className="text-xs text-muted-foreground">{item.desc}</div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
