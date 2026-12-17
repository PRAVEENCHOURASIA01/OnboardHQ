import Link from "next/link";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  CircleDot,
  FilePlus2,
  Pencil,
  RotateCcw,
  ShieldCheck,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
import { History } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import type { Activity } from "@/types/domain";
import { cn } from "@/lib/utils";
import { TimeAgo } from "@/components/shared/time";

const ICONS: Record<string, { icon: LucideIcon; className: string }> = {
  client_created: { icon: FilePlus2, className: "text-primary bg-accent" },
  client_updated: { icon: Pencil, className: "text-slate-600 bg-slate-100" },
  status_changed: { icon: ArrowRightLeft, className: "text-indigo-700 bg-indigo-50" },
  stage_completed: { icon: CheckCircle2, className: "text-emerald-700 bg-emerald-50" },
  stage_reopened: { icon: RotateCcw, className: "text-amber-700 bg-amber-50" },
  task_created: { icon: CircleDot, className: "text-slate-600 bg-slate-100" },
  task_completed: { icon: CheckCircle2, className: "text-emerald-700 bg-emerald-50" },
  task_reopened: { icon: RotateCcw, className: "text-amber-700 bg-amber-50" },
  blocker_reported: { icon: AlertTriangle, className: "text-red-700 bg-red-50" },
  blocker_resolved: { icon: ShieldCheck, className: "text-emerald-700 bg-emerald-50" },
  blocker_reopened: { icon: AlertTriangle, className: "text-amber-700 bg-amber-50" },
  note_added: { icon: StickyNote, className: "text-violet-700 bg-violet-50" },
};

/** Chronological activity list. `showClient` adds the brand name (dashboard feed). */
export function ActivityFeed({ items, showClient = false }: { items: Activity[]; showClient?: boolean }) {
  if (items.length === 0) {
    return (
      <EmptyState
        compact
        icon={History}
        title="No activity yet"
        description="Changes to clients, stages, tasks and blockers will appear here."
      />
    );
  }
  return (
    <ol className="relative px-4 py-3">
      {items.map((item, i) => {
        const { icon: Icon, className } = ICONS[item.action_type] ?? ICONS.client_updated;
        return (
          <li key={item.id} className="relative flex gap-3 pb-4 last:pb-1">
            {i < items.length - 1 && <span className="bg-border absolute top-8 bottom-0 left-3.5 w-px" aria-hidden />}
            <span className={cn("ring-card relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full ring-4", className)}>
              <Icon className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-foreground text-sm leading-snug">
                {showClient && item.client && (
                  <>
                    <Link href={`/clients/${item.client.id}`} className="hover:text-primary font-medium hover:underline">
                      {item.client.brand_name}
                    </Link>
                    <span className="text-muted-foreground"> · </span>
                  </>
                )}
                {item.description}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {item.actor?.full_name ?? "System"} · <TimeAgo value={item.created_at} />
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
