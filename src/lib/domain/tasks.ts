import { todayISO } from "@/lib/dates";

export const TASK_STATUSES = ["todo", "in_progress", "completed"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const TASK_CATEGORIES = ["task", "follow_up"] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];
export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  task: "Task",
  follow_up: "Follow-up",
};

/**
 * A task is overdue when it is not completed and its due date is strictly
 * before today. A task due today is not yet overdue. Same rule as the
 * `overdue_tasks` metric in `get_dashboard_metrics()`.
 */
export function isOverdue(task: { status: string; due_date: string | null }, today: string = todayISO()): boolean {
  return task.status !== "completed" && task.due_date !== null && task.due_date < today;
}

/** Days between today and the due date (negative = overdue). */
export function daysUntilDue(dueDate: string, today: string = todayISO()): number {
  const ms = Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}
