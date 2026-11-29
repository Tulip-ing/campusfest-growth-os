import type {
  CampaignPlan,
  CampaignPortfolioSummary,
  ExperimentDecisionState,
  ExperimentObservation,
  ExperimentRule,
  PlanningAssumptions,
  ScenarioProjection,
} from "./types";

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(Math.round(value));
}

export function computeCampaignSummary(
  campaigns: CampaignPlan[],
  reserveInr: number,
  totalBudgetInr: number,
): CampaignPortfolioSummary {
  const totalCampaignAllocationInr = campaigns.reduce((sum, c) => sum + c.allocationInr, 0);
  const totalPlannedInr = totalCampaignAllocationInr + reserveInr;
  const remainingBudgetInr = totalBudgetInr - totalPlannedInr;
  const budgetUtilizationPct =
    totalBudgetInr > 0 ? Math.round((totalPlannedInr / totalBudgetInr) * 1000) / 10 : 0;
  const conditionalStretchUpside = campaigns.reduce(
    (sum, c) => sum + c.netIncrementalAttendance,
    0,
  );
  const blendedCostPerIncrementalSeatInr =
    conditionalStretchUpside > 0
      ? Math.round(totalCampaignAllocationInr / conditionalStretchUpside)
      : 0;

  return {
    totalCampaignAllocationInr,
    reserveInr,
    totalPlannedInr,
    remainingBudgetInr,
    budgetUtilizationPct,
    conditionalStretchUpside,
    blendedCostPerIncrementalSeatInr,
  };
}

export function computeScenarioProjection(
  assumptions: PlanningAssumptions,
  campaigns: CampaignPlan[],
  activeCampaignIds: Set<string>,
  realizationPct: number,
  reserveInr: number,
): ScenarioProjection {
  const clampedRealization = Math.max(0, Math.min(100, realizationPct)) / 100;
  const active = campaigns.filter((c) => activeCampaignIds.has(c.id));
  const allocatedInr = active.reduce((sum, c) => sum + c.allocationInr, 0);
  const totalCommittedInr = allocatedInr + reserveInr;
  const budgetVarianceInr = assumptions.totalBudgetInr - totalCommittedInr;

  // Conditional stretch upside is scaled by realization rate and added ONCE to base attendance.
  const maxSelectedUplift = active.reduce((sum, c) => sum + c.netIncrementalAttendance, 0);
  const conditionalUpliftAtRealization = Math.round(maxSelectedUplift * clampedRealization);
  const projectedAttendance = assumptions.baseAttendance + conditionalUpliftAtRealization;

  // Interpolate reach & registrations linearly between base and stretch based on uplift share.
  const stretchGap = Math.max(1, assumptions.stretchAttendance - assumptions.baseAttendance);
  const upliftRatio = Math.min(1.25, conditionalUpliftAtRealization / stretchGap);
  const estimatedReach = Math.round(
    assumptions.baseReach + (assumptions.stretchReach - assumptions.baseReach) * upliftRatio,
  );
  const estimatedRegistrations = Math.round(
    assumptions.baseRegistrations +
      (assumptions.stretchRegistrations - assumptions.baseRegistrations) * upliftRatio,
  );

  const reachToRegPct =
    estimatedReach > 0 ? Math.round((estimatedRegistrations / estimatedReach) * 1000) / 10 : 0;
  const regToAttendPct =
    estimatedRegistrations > 0
      ? Math.round((projectedAttendance / estimatedRegistrations) * 1000) / 10
      : 0;

  return {
    activeCampaignCount: active.length,
    allocatedInr,
    reserveInr,
    totalCommittedInr,
    budgetVarianceInr,
    overBudget: totalCommittedInr > assumptions.totalBudgetInr,
    baseAttendance: assumptions.baseAttendance,
    conditionalUpliftAtRealization,
    projectedAttendance,
    exceedsPeakSingleDay: projectedAttendance > assumptions.peakVenueCapacity,
    exceedsTwoDayMax: projectedAttendance > assumptions.twoDayMaxCapacity,
    estimatedReach,
    estimatedRegistrations,
    reachToRegPct,
    regToAttendPct,
  };
}

export function evaluateExperimentDecision(
  rule: ExperimentRule,
  observation: ExperimentObservation | null | undefined,
): ExperimentDecisionState {
  if (!observation) return "awaiting_data";

  let passedCount = 0;
  for (const t of rule.thresholds) {
    const observed = observation.metrics[t.metricLabel];
    if (observed === undefined) return "awaiting_data";
    if (t.operator === ">=" && typeof observed === "number" && typeof t.targetValue === "number") {
      if (observed >= t.targetValue) passedCount += 1;
    } else if (
      t.operator === "<=" &&
      typeof observed === "number" &&
      typeof t.targetValue === "number"
    ) {
      if (observed <= t.targetValue) passedCount += 1;
    } else if (t.operator === "boolean" && observed === t.targetValue) {
      passedCount += 1;
    }
  }

  if (passedCount === rule.thresholds.length) return "scale";
  if (passedCount > 0) return "hold";
  return "stop";
}