import type {
  AudienceSegment,
  CampaignPlan,
  ExperimentRule,
  PlanningAssumptions,
} from "./types";

export const PLANNING_ASSUMPTIONS: PlanningAssumptions = {
  festivalName: "New Delhi CampusFest 2026",
  marketingWeeks: 8,
  festivalDays: 2,
  totalBudgetInr: 300000,
  reserveInr: 40000,
  baseAttendance: 4000,
  stretchAttendance: 6000,
  baseReach: 140000,
  baseRegistrations: 7460,
  stretchReach: 180000,
  stretchRegistrations: 11250,
  peakVenueCapacity: 3500,
  twoDayMaxCapacity: 7000,
  coreStaff: 20,
  ambassadors: 100,
  institutionsLabel: "50+",
  budgetCaution:
    "INR 300,000 encompasses the entire marketing plan; base-case funding attribution is not fully established.",
  upliftCaution:
    "+2,000 incremental attendance is a conditional stretch upside requiring all five initiatives to succeed—never confirmed attainment or double-counted.",
};

export const INITIAL_CAMPAIGNS: CampaignPlan[] = [
  {
    id: "cmp-group-passes",
    name: "Discounted large-group passes",
    allocationInr: 85000,
    netIncrementalAttendance: 700,
    riceScore: 297.5,
    targetSegment: "College",
    status: "Proposed",
    owner: "Growth & Pricing",
    gateWeek: "W2",
  },
  {
    id: "cmp-inter-college",
    name: "Inter-college showdown",
    allocationInr: 75000,
    netIncrementalAttendance: 480,
    riceScore: 192,
    targetSegment: "College",
    status: "Proposed",
    owner: "Campus Ambassadors",
    gateWeek: "W2",
  },
  {
    id: "cmp-national-star",
    name: "Sponsor-backed national star",
    allocationInr: 40000,
    netIncrementalAttendance: 380,
    riceScore: 68.4,
    targetSegment: "College & Young Pros",
    status: "Conditional",
    conditionalNote: "Conditional on sponsorship commitment and venue entry approval",
    owner: "Partnerships & Ops",
    gateWeek: "W3",
  },
  {
    id: "cmp-school-morning",
    name: "School-to-campus morning",
    allocationInr: 35000,
    netIncrementalAttendance: 270,
    riceScore: 63,
    targetSegment: "School",
    status: "Proposed",
    conditionalNote: "Requires institutional & guardian consent",
    owner: "Outreach Team",
    gateWeek: "W3",
  },
  {
    id: "cmp-comedy-food",
    name: "Comedy and food trail",
    allocationInr: 25000,
    netIncrementalAttendance: 170,
    riceScore: 51,
    targetSegment: "Young Pros & College",
    status: "Proposed",
    owner: "Programming",
    gateWeek: "W6",
  },
];

export const AUDIENCE_SEGMENTS: AudienceSegment[] = [
  {
    id: "seg-college",
    label: "College Students",
    sharePct: 45,
    priority: "Highest",
    notes: "Primary growth engine across 50+ partner institutions and 100 ambassadors.",
  },
  {
    id: "seg-school",
    label: "School Students",
    sharePct: 25,
    priority: "High",
    notes: "Structured morning programming with school coordination and consent.",
  },
  {
    id: "seg-young-pros",
    label: "Young Professionals",
    sharePct: 20,
    priority: "High",
    notes: "Evening draw via headliner, comedy, and curated food trail.",
  },
  {
    id: "seg-working-adults",
    label: "Working Adults",
    sharePct: 7,
    priority: "Standard",
    notes: "Organic weekend footfall and family accompaniment.",
  },
  {
    id: "seg-mature-adults",
    label: "Mature Adults",
    sharePct: 3,
    priority: "Standard",
    notes: "Community guests and institutional invitees.",
  },
];

export const EXPERIMENT_RULES: ExperimentRule[] = [
  {
    id: "exp-group-passes",
    campaignId: "cmp-group-passes",
    campaignName: "Discounted large-group passes",
    decisionWeek: "W2",
    ruleSummary: "Scale if lift >= 15% AND cost per extra seat <= INR 40",
    thresholds: [
      { metricLabel: "Scale lift", operator: ">=", targetValue: 15, unit: "%" },
      { metricLabel: "Cost / extra seat", operator: "<=", targetValue: 40, unit: "INR" },
    ],
  },
  {
    id: "exp-inter-college",
    campaignId: "cmp-inter-college",
    campaignName: "Inter-college showdown",
    decisionWeek: "W2",
    ruleSummary: "Scale if confirmed competing teams >= 30 teams",
    thresholds: [
      { metricLabel: "Confirmed teams", operator: ">=", targetValue: 30, unit: "teams" },
    ],
  },
  {
    id: "exp-national-star",
    campaignId: "cmp-national-star",
    campaignName: "Sponsor-backed national star",
    decisionWeek: "W3",
    ruleSummary: "Scale if RSVP uplift >= 25% AND sponsorship + entry approvals secured",
    thresholds: [
      { metricLabel: "RSVP uplift", operator: ">=", targetValue: 25, unit: "%" },
      { metricLabel: "Sponsorship & entry approvals", operator: "boolean", targetValue: true, unit: "approval" },
    ],
    requiresExternalApproval: "Sponsorship contract + venue entry approval",
  },
  {
    id: "exp-school-morning",
    campaignId: "cmp-school-morning",
    campaignName: "School-to-campus morning",
    decisionWeek: "W3",
    ruleSummary: "Scale if confirmed seats with consent >= 100",
    thresholds: [
      { metricLabel: "Confirmed seats w/ consent", operator: ">=", targetValue: 100, unit: "seats" },
    ],
    requiresExternalApproval: "Guardian & school consent forms",
  },
  {
    id: "exp-comedy-food",
    campaignId: "cmp-comedy-food",
    campaignName: "Comedy and food trail",
    decisionWeek: "W6",
    ruleSummary: "Scale if RSVPs >= 120 AND cost per RSVP <= INR 35",
    thresholds: [
      { metricLabel: "Confirmed RSVPs", operator: ">=", targetValue: 120, unit: "RSVPs" },
      { metricLabel: "Cost / RSVP", operator: "<=", targetValue: 35, unit: "INR" },
    ],
  },
];

export const SUGGESTED_COPILOT_PROMPTS = [
  "Compare RICE efficiency across all five New Delhi campaigns if reserve shifts to INR 50,000.",
  "What W2 decision gate failures would trigger reallocating budget from inter-college showdown?",
  "How does two-day venue turnover affect our 6,000 stretch attendance ceiling vs 3,500 peak capacity?",
  "Draft an ambassador mobilization checklist for 50+ institutions targeting the 45% College segment.",
];