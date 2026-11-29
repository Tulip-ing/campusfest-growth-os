import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HistoricalEmptyState } from "@/components/growth-os/historical-empty-state";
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
import { AUDIENCE_SEGMENTS, PLANNING_ASSUMPTIONS } from "@/lib/growth-os/constants";
import { formatNumber } from "@/lib/growth-os/metrics";
import { useGrowthOs } from "@/lib/growth-os/store";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Funnel & Audience Analytics — CampusFest Growth OS" },
      {
        name: "description",
        content: "Base vs stretch acquisition funnel assumptions and target audience segmentation.",
      },
      { property: "og:title", content: "Funnel & Audience Analytics — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "Base vs stretch acquisition funnel assumptions and target audience segmentation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AnalyticsPage,
});

const SEGMENT_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function AnalyticsPage() {
  const { mode } = useGrowthOs();

  if (mode === "historical_2025") {
    return <HistoricalEmptyState sectionName="Funnel & Audience Analytics" />;
  }

  const baseReachToReg = (
    (PLANNING_ASSUMPTIONS.baseRegistrations / PLANNING_ASSUMPTIONS.baseReach) *
    100
  ).toFixed(2);
  const stretchReachToReg = (
    (PLANNING_ASSUMPTIONS.stretchRegistrations / PLANNING_ASSUMPTIONS.stretchReach) *
    100
  ).toFixed(2);
  const baseRegToAttend = (
    (PLANNING_ASSUMPTIONS.baseAttendance / PLANNING_ASSUMPTIONS.baseRegistrations) *
    100
  ).toFixed(1);
  const stretchRegToAttend = (
    (PLANNING_ASSUMPTIONS.stretchAttendance / PLANNING_ASSUMPTIONS.stretchRegistrations) *
    100
  ).toFixed(1);

  const funnelChartData = [
    {
      stage: "Registrations",
      Base: PLANNING_ASSUMPTIONS.baseRegistrations,
      Stretch: PLANNING_ASSUMPTIONS.stretchRegistrations,
    },
    {
      stage: "Attendance",
      Base: PLANNING_ASSUMPTIONS.baseAttendance,
      Stretch: PLANNING_ASSUMPTIONS.stretchAttendance,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-gold">
          Planning Assumptions · Acquisition & Mix
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
          Funnel & Audience Analytics
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Planned Reach (Base / Stretch)</CardDescription>
          </CardHeader>
          <CardContent className="font-mono text-lg font-semibold tabular-nums">
            {formatNumber(PLANNING_ASSUMPTIONS.baseReach)} /{" "}
            {formatNumber(PLANNING_ASSUMPTIONS.stretchReach)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Planned Registrations</CardDescription>
          </CardHeader>
          <CardContent className="font-mono text-lg font-semibold tabular-nums">
            {formatNumber(PLANNING_ASSUMPTIONS.baseRegistrations)} /{" "}
            {formatNumber(PLANNING_ASSUMPTIONS.stretchRegistrations)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Reach → Reg Rate</CardDescription>
          </CardHeader>
          <CardContent className="font-mono text-lg font-semibold tabular-nums">
            {baseReachToReg}% / {stretchReachToReg}%
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Reg → Attendance Rate</CardDescription>
          </CardHeader>
          <CardContent className="font-mono text-lg font-semibold tabular-nums">
            {baseRegToAttend}% / {stretchRegToAttend}%
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Base vs Stretch Conversion Funnel</CardTitle>
            <CardDescription>
              Stretch figures reflect conditional full-plan upside (not confirmed actuals)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelChartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value: number) => formatNumber(value)}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                      backgroundColor: "var(--color-card)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Base" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} maxBarSize={48} />
                  <Bar dataKey="Stretch" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Target Audience Segmentation</CardTitle>
            <CardDescription>
              Reference target mix: College 45% (Highest), School 25% & Young Pros 20% (High)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={AUDIENCE_SEGMENTS}
                    dataKey="sharePct"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {AUDIENCE_SEGMENTS.map((seg, idx) => (
                      <Cell key={seg.id} fill={SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${value}%`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Segment Priority Matrix</CardTitle>
          <CardDescription>Implied attendance share at 4,000 base and 6,000 stretch targets</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Segment</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead className="text-right">Target Share</TableHead>
                <TableHead className="text-right">Base (4,000)</TableHead>
                <TableHead className="text-right">Stretch (6,000)</TableHead>
                <TableHead>Planning Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {AUDIENCE_SEGMENTS.map((seg) => (
                <TableRow key={seg.id}>
                  <TableCell className="font-medium">{seg.label}</TableCell>
                  <TableCell>
                    <Badge
                      variant={seg.priority === "Highest" ? "default" : "secondary"}
                      className={
                        seg.priority === "High"
                          ? "border-gold/40 bg-gold-muted text-foreground"
                          : undefined
                      }
                    >
                      {seg.priority}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{seg.sharePct}%</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatNumber((PLANNING_ASSUMPTIONS.baseAttendance * seg.sharePct) / 100)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatNumber((PLANNING_ASSUMPTIONS.stretchAttendance * seg.sharePct) / 100)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{seg.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}