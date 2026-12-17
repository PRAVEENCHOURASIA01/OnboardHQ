import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanupTestClients, createTestClient, signedIn, type Db } from "./helpers";
import { averageDurationDays, completionRate, parseDashboardMetrics } from "@/lib/domain/metrics";
import { todayISO } from "@/lib/dates";

let db: Db;
beforeAll(async () => {
  ({ db } = await signedIn());
});
afterAll(cleanupTestClients);

/** Recompute every dashboard figure from raw rows and compare with the SQL function. */
async function expected() {
  const [{ data: clients }, { data: tasks }, { data: blockers }] = await Promise.all([
    db.from("clients").select("onboarding_status, start_date, completed_at"),
    db.from("tasks").select("status, due_date, priority"),
    db.from("blockers").select("status"),
  ]);
  const completed = clients!.filter((c) => c.onboarding_status === "completed");
  return {
    total_clients: clients!.length,
    active_onboardings: clients!.length - completed.length,
    completed_onboardings: completed.length,
    on_hold: clients!.filter((c) => c.onboarding_status === "on_hold").length,
    overdue_tasks: tasks!.filter((t) => t.status !== "completed" && t.due_date !== null && t.due_date < todayISO()).length,
    open_blockers: blockers!.filter((b) => b.status !== "resolved").length,
    completion_rate: completionRate(completed.length, clients!.length),
    avg_onboarding_days: averageDurationDays(completed),
    tasks_completed: tasks!.filter((t) => t.status === "completed").length,
    tasks_pending: tasks!.filter((t) => t.status !== "completed").length,
  };
}

describe("dashboard metrics", () => {
  it("match an independent calculation from the raw records", async () => {
    const { data, error } = await db.rpc("get_dashboard_metrics");
    expect(error).toBeNull();
    const m = parseDashboardMetrics(data);
    const e = await expected();
    expect(m).toMatchObject(e);
    const pipelineTotal = Object.values(m.pipeline).reduce((a, b) => a + b, 0);
    expect(pipelineTotal).toBe(m.total_clients);
  });

  it("react to new data: a new client and an overdue task", async () => {
    const before = parseDashboardMetrics((await db.rpc("get_dashboard_metrics")).data);
    const clientId = await createTestClient(db);
    await db.from("tasks").insert({ client_id: clientId, title: "late", due_date: "2020-01-01" });
    await db.from("blockers").insert({ client_id: clientId, title: "stuck" });
    const after = parseDashboardMetrics((await db.rpc("get_dashboard_metrics")).data);
    expect(after.total_clients).toBe(before.total_clients + 1);
    expect(after.active_onboardings).toBe(before.active_onboardings + 1);
    expect(after.overdue_tasks).toBe(before.overdue_tasks + 1);
    expect(after.open_blockers).toBe(before.open_blockers + 1);
    expect(after.pipeline.new).toBe(before.pipeline.new + 1);
  });

  it("onboarding trend returns one row per month with non-negative counts", async () => {
    const { data, error } = await db.rpc("get_onboarding_trend", { p_months: 6 });
    expect(error).toBeNull();
    expect(data).toHaveLength(6);
    for (const row of data!) {
      expect(Number(row.active)).toBeGreaterThanOrEqual(0);
      expect(Number(row.completed)).toBeGreaterThanOrEqual(0);
    }
    const months = data!.map((r) => r.month);
    expect([...months].sort()).toEqual(months);
  });
});
