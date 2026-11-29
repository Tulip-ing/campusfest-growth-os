import { describe, expect, it } from "vitest";
import {
  EXPERIMENT_RULES,
  INITIAL_CAMPAIGNS,
  PLANNING_ASSUMPTIONS,
} from "@/lib/growth-os/constants";
import {
  computeCampaignSummary,
  computeScenarioProjection,
  evaluateExperimentDecision,
} from "@/lib/growth-os/metrics";

describe("CampusFest Growth OS metric engine", () => {
  it("sums the 5 proposed campaigns plus INR 40,000 reserve to exactly INR 300,000", () => {
    const summary = computeCampaignSummary(
      INITIAL_CAMPAIGNS,
      PLANNING_ASSUMPTIONS.reserveInr,
      PLANNING_ASSUMPTIONS.totalBudgetInr,
    );
    expect(summary.totalCampaignAllocationInr).toBe(260000);
    expect(summary.reserveInr).toBe(40000);
    expect(summary.totalPlannedInr).toBe(300000);
    expect(summary.conditionalStretchUpside).toBe(2000);
  });

  it("applies conditional stretch upside once without double-counting", () => {
    const allIds = new Set(INITIAL_CAMPAIGNS.map((c) => c.id));
    const full = computeScenarioProjection(
      PLANNING_ASSUMPTIONS,
      INITIAL_CAMPAIGNS,
      allIds,
      100,
      PLANNING_ASSUMPTIONS.reserveInr,
    );
    expect(full.projectedAttendance).toBe(6000);
    expect(full.conditionalUpliftAtRealization).toBe(2000);

    const half = computeScenarioProjection(
      PLANNING_ASSUMPTIONS,
      INITIAL_CAMPAIGNS,
      allIds,
      50,
      PLANNING_ASSUMPTIONS.reserveInr,
    );
    expect(half.projectedAttendance).toBe(5000);
  });

  it("returns awaiting_data when no experiment observations exist", () => {
    for (const rule of EXPERIMENT_RULES) {
      expect(evaluateExperimentDecision(rule, null)).toBe("awaiting_data");
    }
  });

  it("evaluates W2 group passes threshold accurately when real observations are provided", () => {
    const groupRule = EXPERIMENT_RULES[0];
    expect(groupRule).toBeDefined();
    if (!groupRule) return;

    expect(
      evaluateExperimentDecision(groupRule, {
        experimentId: groupRule.id,
        observedAt: "2026-02-01",
        metrics: { "Scale lift": 16, "Cost / extra seat": 38 },
      }),
    ).toBe("scale");

    expect(
      evaluateExperimentDecision(groupRule, {
        experimentId: groupRule.id,
        observedAt: "2026-02-01",
        metrics: { "Scale lift": 18, "Cost / extra seat": 45 },
      }),
    ).toBe("hold");
  });
});