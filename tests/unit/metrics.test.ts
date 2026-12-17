import { describe, expect, it } from "vitest";
import { averageDurationDays, completionRate, parseDashboardMetrics } from "@/lib/domain/metrics";

describe("metric formulas", () => {
  it("completion rate = completed / total × 100 (one decimal)", () => {
    expect(completionRate(6, 18)).toBe(33.3);
    expect(completionRate(1, 3)).toBe(33.3);
    expect(completionRate(3, 3)).toBe(100);
    expect(completionRate(0, 5)).toBe(0);
  });

  it("completion rate is undefined (null) without clients", () => {
    expect(completionRate(0, 0)).toBeNull();
  });

  it("average duration averages completion − start over completed clients only", () => {
    expect(
      averageDurationDays([
        { start_date: "2026-01-01", completed_at: "2026-01-31T10:00:00Z" }, // 30
        { start_date: "2026-02-01", completed_at: "2026-02-11T23:00:00Z" }, // 10
        { start_date: "2026-03-01", completed_at: null }, // ignored
      ]),
    ).toBe(20);
    expect(averageDurationDays([{ start_date: "2026-03-01", completed_at: null }])).toBeNull();
  });
});

describe("parseDashboardMetrics", () => {
  it("normalises numeric strings, nulls and missing pipeline statuses", () => {
    const m = parseDashboardMetrics({
      total_clients: 4,
      active_onboardings: "3",
      completed_onboardings: 1,
      overdue_tasks: 2,
      open_blockers: 0,
      completion_rate: "25.0",
      avg_onboarding_days: null,
      pipeline: { new: 2, testing: "1", completed: 1 },
      tasks_by_priority: { high: { completed: 1, pending: "2" } },
    });
    expect(m.active_onboardings).toBe(3);
    expect(m.completion_rate).toBe(25);
    expect(m.avg_onboarding_days).toBeNull();
    expect(m.pipeline).toEqual({ new: 2, requirements_pending: 0, setup_in_progress: 0, testing: 1, completed: 1, on_hold: 0 });
    expect(m.tasks_by_priority.high).toEqual({ completed: 1, pending: 2 });
    expect(m.tasks_by_priority.low).toEqual({ completed: 0, pending: 0 });
  });

  it("survives an empty payload", () => {
    const m = parseDashboardMetrics(null);
    expect(m.total_clients).toBe(0);
    expect(m.completion_rate).toBeNull();
  });
});
