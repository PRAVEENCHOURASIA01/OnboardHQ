import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDaysISO, todayISO } from "@/lib/dates";
import { parseDashboardMetrics, type DashboardMetrics } from "@/lib/domain/metrics";
import type { Activity, Blocker, ClientRow, Task } from "@/types/domain";
import { unwrap } from "./shared";

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const supabase = await createClient();
  const result = await supabase.rpc("get_dashboard_metrics");
  return parseDashboardMetrics(unwrap(result, "dashboard metrics"));
}

export interface TrendPoint {
  month: string;
  completed: number;
  active: number;
}

export async function getOnboardingTrend(months = 6): Promise<TrendPoint[]> {
  const supabase = await createClient();
  const result = await supabase.rpc("get_onboarding_trend", { p_months: months });
  const rows = unwrap(result, "onboarding trend") as { month: string; completed: number; active: number }[];
  return rows.map((r) => ({ month: r.month, completed: Number(r.completed), active: Number(r.active) }));
}

export async function getRecentActivity(limit = 12): Promise<Activity[]> {
  const supabase = await createClient();
  const result = await supabase
    .from("activity_logs")
    .select("id, client_id, action_type, description, created_at, actor:profiles(full_name), client:clients(id, brand_name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  return unwrap(result, "recent activity") as unknown as Activity[];
}

export interface AttentionData {
  overdueTasks: Task[];
  upcomingFollowUps: Task[];
  urgentBlockers: Blocker[];
  onHoldClients: Pick<ClientRow, "id" | "brand_name" | "manager_name" | "updated_at">[];
}

/** The "needs attention" lists on the dashboard. */
export async function getAttentionItems(): Promise<AttentionData> {
  const supabase = await createClient();
  const today = todayISO();
  const nextWeek = addDaysISO(7);
  const taskSelect = "*, client:clients(id, brand_name), manager:profiles(id, full_name)";

  const [overdue, followUps, blockers, onHold] = await Promise.all([
    supabase.from("tasks").select(taskSelect).neq("status", "completed").lt("due_date", today).order("due_date").limit(6),
    supabase
      .from("tasks")
      .select(taskSelect)
      .eq("category", "follow_up")
      .neq("status", "completed")
      .gte("due_date", today)
      .lte("due_date", nextWeek)
      .order("due_date")
      .limit(6),
    supabase
      .from("blockers")
      .select("*, client:clients(id, brand_name), manager:profiles(id, full_name)")
      .neq("status", "resolved")
      .in("severity", ["high", "critical"])
      .order("reported_at", { ascending: false })
      .limit(6),
    supabase.from("client_overview").select("id, brand_name, manager_name, updated_at").eq("onboarding_status", "on_hold").limit(6),
  ]);

  return {
    overdueTasks: unwrap(overdue, "overdue tasks") as unknown as Task[],
    upcomingFollowUps: unwrap(followUps, "follow-ups") as unknown as Task[],
    urgentBlockers: (unwrap(blockers, "blockers") as unknown as Blocker[]).sort((a, b) =>
      a.severity === b.severity ? 0 : a.severity === "critical" ? -1 : 1,
    ),
    onHoldClients: unwrap(onHold, "on-hold clients") as unknown as AttentionData["onHoldClients"],
  };
}
