import { getSupabase } from "./supabase";

export const HISTORY_START = "2025-01-15";
export const HISTORY_END = "2025-04-20";

interface Summary {
  external_identified: number;
  campaign_attributed_identified: number;
  unique_external_registrants: number;
  verified_external_attendees: number;
  historical_spend_inr: number;
  spend_per_verified_attendee_inr: number | null;
}
interface Campaign {
  campaign_id: string;
  campaign_name: string;
  identified: number;
  registered: number;
  attended: number;
  spend_inr: number;
}
interface Day { day: string; distinct_verified_external: number }
interface DailyPoint { day: string; cum_identified: number; cum_registered: number }
interface Target { target_version: string; visitors_goal: number }

async function read<T>(fn: string, asOf?: string): Promise<T[]> {
  const { data, error } = await getSupabase().rpc(fn, asOf ? { p_asof: asOf } : {});
  if (error) throw error;
  return data ?? [];
}

export async function readHistoricalSnapshot(asOf: string) {
  const [sources, summaries, campaigns, days, targets, daily] = await Promise.all([
    read<{ table_name: string; raw_rows: number }>("api_data_quality"),
    read<Summary>("api_historical_summary", asOf),
    read<Campaign>("api_funnel_by_campaign", asOf),
    read<Day>("api_attendance_by_day", asOf),
    read<Target>("api_targets_as_of", asOf),
    read<DailyPoint>("api_daily_series", asOf),
  ]);
  return {
    imported: sources.some((source) => source.table_name === "check_ins" && source.raw_rows > 0),
    summary: summaries[0], campaigns, days, daily, target: targets[0],
  };
}
