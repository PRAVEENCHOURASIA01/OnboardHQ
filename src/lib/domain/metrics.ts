import { CLIENT_STATUSES, type ClientStatus } from "./status";
import { TASK_PRIORITIES, type TaskPriority } from "./tasks";

/** Shape returned by the `get_dashboard_metrics()` database function. */
export interface DashboardMetrics {
  total_clients: number;
  active_onboardings: number;
  completed_onboardings: number;
  on_hold: number;
  overdue_tasks: number;
  open_blockers: number;
  /** completed / total × 100, one decimal; null when there are no clients. */
  completion_rate: number | null;
  /** mean(completion date − start date) in days over completed clients; null if none. */
  avg_onboarding_days: number | null;
  tasks_completed: number;
  tasks_pending: number;
  pipeline: Record<ClientStatus, number>;
  tasks_by_priority: Record<TaskPriority, { completed: number; pending: number }>;
}

const toNumber = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" ? Number(v) : 0);
const toNullableNumber = (v: unknown) => (v === null || v === undefined ? null : toNumber(v));

/** Normalise the JSON from Postgres (numerics may arrive as strings). */
export function parseDashboardMetrics(raw: unknown): DashboardMetrics {
  const r = (raw ?? {}) as Record<string, unknown>;
  const pipelineRaw = (r.pipeline ?? {}) as Record<string, unknown>;
  const pipeline = Object.fromEntries(CLIENT_STATUSES.map((s) => [s, toNumber(pipelineRaw[s])])) as Record<ClientStatus, number>;
  return {
    total_clients: toNumber(r.total_clients),
    active_onboardings: toNumber(r.active_onboardings),
    completed_onboardings: toNumber(r.completed_onboardings),
    on_hold: toNumber(r.on_hold),
    overdue_tasks: toNumber(r.overdue_tasks),
    open_blockers: toNumber(r.open_blockers),
    completion_rate: toNullableNumber(r.completion_rate),
    avg_onboarding_days: toNullableNumber(r.avg_onboarding_days),
    tasks_completed: toNumber(r.tasks_completed),
    tasks_pending: toNumber(r.tasks_pending),
    pipeline,
    tasks_by_priority: Object.fromEntries(
      TASK_PRIORITIES.map((p) => {
        const v = ((r.tasks_by_priority ?? {}) as Record<string, Record<string, unknown>>)[p] ?? {};
        return [p, { completed: toNumber(v.completed), pending: toNumber(v.pending) }];
      }),
    ) as DashboardMetrics["tasks_by_priority"],
  };
}

/** Reference implementation of the completion-rate formula (used in tests). */
export function completionRate(completed: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((completed / total) * 1000) / 10;
}

/** Reference implementation of average onboarding duration in days. */
export function averageDurationDays(clients: ReadonlyArray<{ start_date: string; completed_at: string | null }>): number | null {
  const durations = clients
    .filter((c) => c.completed_at)
    .map((c) => {
      const end = Date.parse(`${c.completed_at!.slice(0, 10)}T00:00:00Z`);
      const start = Date.parse(`${c.start_date}T00:00:00Z`);
      return (end - start) / 86_400_000;
    });
  if (durations.length === 0) return null;
  return Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10;
}
