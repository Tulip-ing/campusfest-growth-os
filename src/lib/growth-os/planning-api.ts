import { INITIAL_CAMPAIGNS } from "./constants";
import { ensureSession, getSupabase } from "./supabase";
import type { CampaignPlan, GrowthTask, TaskStatus } from "./types";

const backendIds = ["cmp_group", "cmp_showdown", "cmp_star", "cmp_school", "cmp_comedy"];
const byId = new Map(INITIAL_CAMPAIGNS.map((entry, i) => [entry.id, backendIds[i]]));

interface CampaignRow {
  campaign_id: string;
  campaign: string;
  budget_inr: number;
  net_attendee_lift: number;
  rice_score: number;
  target_segment: string;
  status: string;
  owner_name: string | null;
  owner_role: string;
  checkpoint_week: string;
}
interface TaskRow {
  task_id: string;
  task_name: string;
  owner: string | null;
  due_week: number | null;
  status: TaskStatus | "blocked";
  priority: GrowthTask["priority"];
}

async function must<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function readPlanningWorkspace() {
  await ensureSession();
  const client = getSupabase();
  const [campaignRows, taskRows] = await Promise.all([
    must(client.rpc("api_session_campaigns")) as Promise<CampaignRow[]>,
    must(client.from("plan_tasks").select("task_id,task_name,owner,due_week,status,priority").order("created_at", { ascending: false })) as Promise<TaskRow[]>,
  ]);
  const campaigns = campaignRows.flatMap((row) => {
    const baseline = INITIAL_CAMPAIGNS[backendIds.indexOf(row.campaign_id)];
    if (!baseline) return [];
    const status = ["testing", "scaling", "done"].includes(row.status) ? "Active"
      : ["stopped", "changed"].includes(row.status) ? "Paused" : baseline.status;
    return [{
      ...baseline, name: row.campaign, allocationInr: row.budget_inr, status,
      netIncrementalAttendance: row.net_attendee_lift, riceScore: row.rice_score,
      targetSegment: row.target_segment, owner: row.owner_name ?? row.owner_role,
      gateWeek: row.checkpoint_week,
    } satisfies CampaignPlan];
  });
  const tasks: GrowthTask[] = taskRows.map((row) => ({
    id: row.task_id, title: row.task_name, owner: row.owner ?? "Unassigned",
    dueWeek: row.due_week === null ? "Unscheduled" : "W" + row.due_week,
    status: row.status === "blocked" ? "in_progress" : row.status, priority: row.priority,
  }));
  return { campaigns, tasks };
}

export const saveCampaign = async (campaign: CampaignPlan) => {
  await ensureSession();
  await must(getSupabase().rpc("api_update_session_campaign", {
    p_campaign_id: byId.get(campaign.id),
    p_patch: {
      budget_inr: campaign.allocationInr, owner_name: campaign.owner,
      status: { Proposed: "planned", Conditional: "planned", Active: "testing", Paused: "stopped" }[campaign.status],
    },
  }));
};

export async function restoreCampaigns() {
  await ensureSession();
  await must(getSupabase().rpc("api_reset_session_campaigns"));
}

export async function createTask(task: Omit<GrowthTask, "id">) {
  await ensureSession();
  await must(getSupabase().from("plan_tasks").insert({
    task_name: task.title, owner: task.owner, status: task.status, priority: task.priority,
    due_week: Number(task.dueWeek.match(/\d+/)?.[0]) || null,
  }));
}
export async function changeTaskStatus(id: string, status: TaskStatus) {
  await ensureSession();
  await must(getSupabase().from("plan_tasks").update({ status }).eq("task_id", id).select("task_id").single());
}
export async function removeTask(id: string) {
  await ensureSession();
  await must(getSupabase().from("plan_tasks").delete().eq("task_id", id).select("task_id").single());
}
