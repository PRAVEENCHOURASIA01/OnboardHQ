import { cn } from "@/lib/utils";
import { STATUS_LABELS, type ClientStatus } from "@/lib/domain/status";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/domain/tasks";
import { BLOCKER_STATUS_LABELS, SEVERITY_LABELS, type BlockerSeverity, type BlockerStatus } from "@/lib/domain/blockers";

function Pill({ className, dot, children }: { className: string; dot?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap", className)}
    >
      {dot && <span className={cn("size-1.5 rounded-full", dot)} aria-hidden />}
      {children}
    </span>
  );
}

const STATUS_STYLES: Record<ClientStatus, { pill: string; dot: string }> = {
  new: { pill: "border-slate-200 bg-slate-50 text-slate-700", dot: "bg-slate-400" },
  requirements_pending: { pill: "border-amber-200 bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  setup_in_progress: { pill: "border-indigo-200 bg-indigo-50 text-indigo-700", dot: "bg-indigo-500" },
  testing: { pill: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  completed: { pill: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  on_hold: { pill: "border-red-200 bg-red-50 text-red-700", dot: "bg-red-500" },
};
export const STATUS_DOT = Object.fromEntries(Object.entries(STATUS_STYLES).map(([k, v]) => [k, v.dot])) as Record<ClientStatus, string>;

export function StatusBadge({ status }: { status: ClientStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <Pill className={s.pill} dot={s.dot}>
      {STATUS_LABELS[status]}
    </Pill>
  );
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "border-slate-200 bg-white text-slate-600",
  medium: "border-sky-200 bg-sky-50 text-sky-700",
  high: "border-amber-200 bg-amber-50 text-amber-800",
  urgent: "border-red-200 bg-red-50 text-red-700",
};
export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Pill className={PRIORITY_STYLES[priority]}>{PRIORITY_LABELS[priority]}</Pill>;
}

const TASK_STATUS_STYLES: Record<TaskStatus, { pill: string; dot: string }> = {
  todo: { pill: "border-slate-200 bg-white text-slate-700", dot: "bg-slate-400" },
  in_progress: { pill: "border-indigo-200 bg-indigo-50 text-indigo-700", dot: "bg-indigo-500" },
  completed: { pill: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const s = TASK_STATUS_STYLES[status];
  return (
    <Pill className={s.pill} dot={s.dot}>
      {TASK_STATUS_LABELS[status]}
    </Pill>
  );
}

export function CategoryBadge({ category }: { category: TaskCategory }) {
  return (
    <Pill
      className={category === "follow_up" ? "border-violet-200 bg-violet-50 text-violet-700" : "border-slate-200 bg-white text-slate-600"}
    >
      {CATEGORY_LABELS[category]}
    </Pill>
  );
}

const SEVERITY_STYLES: Record<BlockerSeverity, string> = {
  low: "border-slate-200 bg-white text-slate-600",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  high: "border-orange-200 bg-orange-50 text-orange-700",
  critical: "border-red-300 bg-red-100 text-red-800",
};
export function SeverityBadge({ severity }: { severity: BlockerSeverity }) {
  return <Pill className={SEVERITY_STYLES[severity]}>{SEVERITY_LABELS[severity]}</Pill>;
}

const BLOCKER_STATUS_STYLES: Record<BlockerStatus, { pill: string; dot: string }> = {
  open: { pill: "border-red-200 bg-red-50 text-red-700", dot: "bg-red-500" },
  in_progress: { pill: "border-amber-200 bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  resolved: { pill: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};
export function BlockerStatusBadge({ status }: { status: BlockerStatus }) {
  const s = BLOCKER_STATUS_STYLES[status];
  return (
    <Pill className={s.pill} dot={s.dot}>
      {BLOCKER_STATUS_LABELS[status]}
    </Pill>
  );
}

export function OverdueBadge() {
  return <Pill className="border-red-200 bg-red-50 text-red-700">Overdue</Pill>;
}
