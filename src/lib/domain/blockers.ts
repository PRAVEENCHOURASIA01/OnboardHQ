export const BLOCKER_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type BlockerSeverity = (typeof BLOCKER_SEVERITIES)[number];
export const SEVERITY_LABELS: Record<BlockerSeverity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const BLOCKER_STATUSES = ["open", "in_progress", "resolved"] as const;
export type BlockerStatus = (typeof BLOCKER_STATUSES)[number];
export const BLOCKER_STATUS_LABELS: Record<BlockerStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};

export const SEVERITY_RANK: Record<BlockerSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function isHighPriorityBlocker(b: { severity: string; status: string }) {
  return b.status !== "resolved" && (b.severity === "high" || b.severity === "critical");
}
