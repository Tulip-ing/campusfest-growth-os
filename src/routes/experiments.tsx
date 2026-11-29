import { createFileRoute } from "@tanstack/react-router";
import { Clock, ShieldAlert } from "lucide-react";
import { HistoricalEmptyState } from "@/components/growth-os/historical-empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EXPERIMENT_RULES } from "@/lib/growth-os/constants";
import { experimentIds, ObservationForm, useObservations } from "@/components/growth-os/observations";
import { useGrowthOs } from "@/lib/growth-os/store";

export const Route = createFileRoute("/experiments")({
  head: () => ({
    meta: [
      { title: "Experiment Decision Center — CampusFest Growth OS" },
      {
        name: "description",
        content: "Configured W2, W3, and W6 decision thresholds for New Delhi CampusFest experiments.",
      },
      { property: "og:title", content: "Experiment Decision Center — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "Configured W2, W3, and W6 decision thresholds for New Delhi CampusFest experiments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExperimentsPage,
});

function ExperimentsPage() {
  const { mode } = useGrowthOs();
  const observations = useObservations(mode === "planning_delhi");

  if (mode === "historical_2025") {
    return <HistoricalEmptyState sectionName="Experiment Decision Center" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            Configured Gate Thresholds Â· Zero Fabricated Results
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
            Experiment Decision Center
          </h1>
        </div>
        <Badge variant="outline" className="w-fit border-border bg-muted text-muted-foreground">
          <Clock className="mr-1.5 h-3.5 w-3.5" />
          {observations.count} / {EXPERIMENT_RULES.length} Experiments with observations
        </Badge>
      </div>

      <Alert>
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle className="text-sm font-semibold">Evidence and decision gates</AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Configured gates come from the growth plan. Enter measured values or explicitly label a practice run as SIMULATED.
        </AlertDescription>
      </Alert>

      {observations.status ? <p role="status">{observations.status}</p> : <ObservationForm onSaved={observations.refresh} />}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Decision Gate Schedule</CardTitle>
          <CardDescription>
            Pre-registered scale criteria across Weeks 2, 3, and 6
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gate</TableHead>
                <TableHead>Campaign Experiment</TableHead>
                <TableHead>Configured Scale Threshold</TableHead>
                <TableHead>Approvals / Consent</TableHead>
                <TableHead>Decision State</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {EXPERIMENT_RULES.map((rule, index) => {
                const result = observations.evaluation(experimentIds[index]!);
                const state = result.status;
                return (
                  <TableRow key={rule.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {rule.decisionWeek}
                    </TableCell>
                    <TableCell className="font-medium">{rule.campaignName}</TableCell>
                    <TableCell className="text-sm">
                      <div>{rule.ruleSummary}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {rule.thresholds.map((t) => (
                          <span
                            key={t.metricLabel}
                            className="inline-flex rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                          >
                            {t.metricLabel}{" "}
                            {t.operator === "boolean"
                              ? "required"
                              : `${t.operator} ${t.targetValue}${t.unit === "%" ? "%" : ` ${t.unit}`}`}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {rule.requiresExternalApproval ?? "Internal growth sign-off"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-muted/60 text-muted-foreground">
                        {state === "awaiting_data" ? "Awaiting data" : state}
                      </Badge>
                      <p className="mt-1 text-xs">{result.data_class === "simulated_demo" ? "SIMULATED · " : result.data_class ? "WORKING · " : ""}{result.reasons.join(" ")}</p>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
