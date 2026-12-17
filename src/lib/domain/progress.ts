/**
 * Progress (%) = completed checklist items / total checklist items × 100,
 * rounded to a whole number. Zero items means 0% (never a division by zero).
 * Mirrors the `progress` column of the `client_overview` view.
 */
export function calculateProgress(completed: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const safeCompleted = Math.min(Math.max(completed, 0), total);
  return Math.round((safeCompleted / total) * 100);
}

export function progressFromStages(stages: ReadonlyArray<{ status: string }>): number {
  return calculateProgress(stages.filter((s) => s.status === "completed").length, stages.length);
}
