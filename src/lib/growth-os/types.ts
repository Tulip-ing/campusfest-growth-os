export type WorkspaceMode = "planning_delhi" | "historical_2025";

export type SegmentPriority = "Highest" | "High" | "Standard";

export interface AudienceSegment {
  id: string;
  label: string;
  sharePct: number;
  priority: SegmentPriority;
  notes: string;
}

export interface PlanningAssumptions {
  festivalName: string;
  marketingWeeks: number;
  festivalDays: number;
  totalBudgetInr: number;
  reserveInr: number;
  baseAttendance: number;
  stretchAttendance: number;
  baseReach: number;
  baseRegistrations: number;
  stretchReach: number;
  stretchRegistrations: number;
  peakVenueCapacity: number;
  twoDayMaxCapacity: number;
  coreStaff: number;
  ambassadors: number;
  institutionsLabel: string;
  budgetCaution: string;
  upliftCaution: string;
}

export type CampaignStatus = "Proposed" | "Conditional" | "Active" | "Paused";

export interface CampaignPlan {
  id: string;
  name: string;
  allocationInr: number;
  netIncrementalAttendance: number;
  riceScore: number;
  targetSegment: string;
  status: CampaignStatus;
  conditionalNote?: string;
  owner: string;
  gateWeek: string;
}

export type ExperimentDecisionState = "awaiting_data" | "scale" | "hold" | "stop";

export interface ExperimentThreshold {
  metricLabel: string;
  operator: ">=" | "<=" | "boolean";
  targetValue: number | boolean;
  unit: string;
}

export interface ExperimentRule {
  id: string;
  campaignId: string;
  campaignName: string;
  decisionWeek: string;
  ruleSummary: string;
  thresholds: ExperimentThreshold[];
  requiresExternalApproval?: string;
}

export interface ExperimentObservation {
  experimentId: string;
  observedAt: string;
  metrics: Record<string, number | boolean>;
}

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "High" | "Medium" | "Low";

export interface GrowthTask {
  id: string;
  title: string;
  owner: string;
  dueWeek: string;
  priority: TaskPriority;
  status: TaskStatus;
  campaignId?: string;
}

export interface HistoricalImportState {
  imported: boolean;
  selectedFileName: string | null;
  selectedFileSizeBytes: number | null;
}

export interface CampaignPortfolioSummary {
  totalCampaignAllocationInr: number;
  reserveInr: number;
  totalPlannedInr: number;
  remainingBudgetInr: number;
  budgetUtilizationPct: number;
  conditionalStretchUpside: number;
  blendedCostPerIncrementalSeatInr: number;
}

export interface ScenarioProjection {
  activeCampaignCount: number;
  allocatedInr: number;
  reserveInr: number;
  totalCommittedInr: number;
  budgetVarianceInr: number;
  overBudget: boolean;
  baseAttendance: number;
  conditionalUpliftAtRealization: number;
  projectedAttendance: number;
  exceedsPeakSingleDay: boolean;
  exceedsTwoDayMax: boolean;
  estimatedReach: number;
  estimatedRegistrations: number;
  reachToRegPct: number;
  regToAttendPct: number;
}