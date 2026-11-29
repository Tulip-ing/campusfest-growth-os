import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Pencil, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { HistoricalEmptyState } from "@/components/growth-os/historical-empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PLANNING_ASSUMPTIONS } from "@/lib/growth-os/constants";
import { computeCampaignSummary, formatInr, formatNumber } from "@/lib/growth-os/metrics";
import { useGrowthOs } from "@/lib/growth-os/store";
import type { CampaignPlan, CampaignStatus } from "@/lib/growth-os/types";

export const Route = createFileRoute("/campaigns")({
  head: () => ({
    meta: [
      { title: "Campaigns — CampusFest Growth OS" },
      {
        name: "description",
        content: "Five proposed New Delhi campaigns with RICE scores, allocations, and private workspace edits.",
      },
      { property: "og:title", content: "Campaigns — CampusFest Growth OS" },
      {
        property: "og:description",
        content: "Five proposed New Delhi campaigns with RICE scores, allocations, and private workspace edits.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampaignsPage,
});

type SortKey = "riceScore" | "allocationInr" | "netIncrementalAttendance";

function CampaignsPage() {
  const { mode, planningStatus, campaigns, updateCampaign, resetCampaigns } = useGrowthOs();
  const [sortKey, setSortKey] = useState<SortKey>("riceScore");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editing, setEditing] = useState<CampaignPlan | null>(null);

  const sorted = useMemo(() => {
    const filtered =
      statusFilter === "all"
        ? campaigns
        : campaigns.filter((c) => c.status === statusFilter);
    return [...filtered].sort((a, b) =>
      sortDir === "desc" ? b[sortKey] - a[sortKey] : a[sortKey] - b[sortKey],
    );
  }, [campaigns, sortKey, sortDir, statusFilter]);

  if (mode === "historical_2025") {
    return <HistoricalEmptyState sectionName="Campaigns" />;
  }

  if (planningStatus) return <p role="status">{planningStatus}</p>;

  const summary = computeCampaignSummary(
    campaigns,
    PLANNING_ASSUMPTIONS.reserveInr,
    PLANNING_ASSUMPTIONS.totalBudgetInr,
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.allocationInr < 0 || editing.netIncrementalAttendance < 0 || editing.riceScore < 0) {
      toast.error("Values must be zero or positive.");
      return;
    }
    if (await updateCampaign(editing)) setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            New Delhi · ASSUMPTION / WORKING
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">Campaigns</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[160px] text-xs" aria-label="Filter by status">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Proposed">Proposed</SelectItem>
              <SelectItem value="Conditional">Conditional</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Paused">Paused</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void resetCampaigns()}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Reset Defaults
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Campaign Allocation + Reserve</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-xl font-semibold tabular-nums">
              {formatInr(summary.totalCampaignAllocationInr)} + {formatInr(summary.reserveInr)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {summary.budgetUtilizationPct}% of {formatInr(PLANNING_ASSUMPTIONS.totalBudgetInr)} cap
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Conditional Stretch Upside</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-xl font-semibold tabular-nums">
              +{formatNumber(summary.conditionalStretchUpside)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Conditional on all five initiatives succeeding
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Blended Cost / Incremental Seat</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-xl font-semibold tabular-nums">
              {formatInr(summary.blendedCostPerIncrementalSeatInr)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Excludes {formatInr(summary.reserveInr)} unallocated reserve
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Proposed Campaign Portfolio</CardTitle>
          <CardDescription>
            Budget, owner and status edits are saved to your private planning workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Gate</TableHead>
                <TableHead className="text-right">
                  <Button variant="ghost" size="sm" className="-mr-2 h-8 px-2" onClick={() => toggleSort("allocationInr")}>
                    Allocation <ArrowUpDown className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button variant="ghost" size="sm" className="-mr-2 h-8 px-2" onClick={() => toggleSort("netIncrementalAttendance")}>
                    Net Uplift <ArrowUpDown className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button variant="ghost" size="sm" className="-mr-2 h-8 px-2" onClick={() => toggleSort("riceScore")}>
                    RICE <ArrowUpDown className="ml-1 h-3.5 w-3.5" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {c.targetSegment} · {c.owner}
                      {c.conditionalNote ? ` · ${c.conditionalNote}` : ""}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.status === "Conditional" ? "outline" : "secondary"}>
                      {c.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{c.gateWeek}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatInr(c.allocationInr)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    +{formatNumber(c.netIncrementalAttendance)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium tabular-nums">
                    {c.riceScore}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing({ ...c })}
                      aria-label={`Edit ${c.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Campaign Assumption</DialogTitle>
            <DialogDescription>
              Edit the allocation, owner or status in your workspace. Strategy forecasts remain read-only.
            </DialogDescription>
          </DialogHeader>
          {editing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cmp-name">Campaign Name</Label>
                <Input
                  id="cmp-name"
                  readOnly
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-alloc">Allocation (INR)</Label>
                  <Input
                    id="cmp-alloc"
                    type="number"
                    min={0}
                    value={editing.allocationInr}
                    onChange={(e) =>
                      setEditing({ ...editing, allocationInr: Number(e.target.value) || 0 })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-uplift">Net Uplift (Seats)</Label>
                  <Input
                    id="cmp-uplift"
                  readOnly
                    type="number"
                    min={0}
                    value={editing.netIncrementalAttendance}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        netIncrementalAttendance: Number(e.target.value) || 0,
                      })
                    }
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-rice">RICE Score</Label>
                  <Input
                    id="cmp-rice"
                  readOnly
                    type="number"
                    step="0.1"
                    min={0}
                    value={editing.riceScore}
                    onChange={(e) =>
                      setEditing({ ...editing, riceScore: Number(e.target.value) || 0 })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cmp-status">Status</Label>
                  <Select
                    value={editing.status}
                    onValueChange={(v) => setEditing({ ...editing, status: v as CampaignStatus })}
                  >
                    <SelectTrigger id="cmp-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Proposed">Proposed</SelectItem>
                      <SelectItem value="Conditional">Conditional</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Paused">Paused</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Campaign</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
