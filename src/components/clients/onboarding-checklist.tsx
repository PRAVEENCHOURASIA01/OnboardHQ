"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { ProgressBar } from "@/components/shared/progress-bar";
import { setStageCompletedAction } from "@/lib/actions/clients";
import { progressFromStages } from "@/lib/domain/progress";
import { cn } from "@/lib/utils";
import type { Stage } from "@/types/domain";
import { LocalDate } from "@/components/shared/time";

type Filter = "all" | "pending" | "completed";

export function OnboardingChecklist({ stages }: { stages: Stage[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [, startTransition] = useTransition();
  // Optimistic toggle: the checkbox responds instantly; the server result
  // (or a rollback on error) replaces it once the action settles.
  const [optimistic, setOptimistic] = useOptimistic(stages, (current, update: { id: string; completed: boolean }) =>
    current.map((s) =>
      s.id === update.id
        ? { ...s, status: update.completed ? "completed" : "pending", completed_at: update.completed ? new Date().toISOString() : null }
        : s,
    ),
  );

  const done = optimistic.filter((s) => s.status === "completed").length;
  const progress = progressFromStages(optimistic);
  const visible = optimistic.filter((s) => filter === "all" || s.status === filter);
  const nextPending = optimistic.find((s) => s.status !== "completed");

  const toggle = (stage: Stage, completed: boolean) =>
    startTransition(async () => {
      setOptimistic({ id: stage.id, completed });
      const result = await setStageCompletedAction({ stage_id: stage.id, completed });
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });

  return (
    <div>
      <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ProgressBar value={progress} className="max-w-xs flex-1" />
          <span className="text-muted-foreground text-xs whitespace-nowrap">
            {done} of {optimistic.length} stages
          </span>
        </div>
        <div className="bg-muted/40 flex rounded-lg border p-0.5 text-xs" role="tablist" aria-label="Filter stages">
          {(["all", "pending", "completed"] as const).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium capitalize transition-colors",
                filter === f ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      {optimistic.length === 0 ? (
        <p className="text-muted-foreground px-4 py-6 text-sm">This client has no checklist stages.</p>
      ) : visible.length === 0 ? (
        <p className="text-muted-foreground px-4 py-6 text-sm">No {filter} stages.</p>
      ) : (
        <ol className="divide-y">
          {visible.map((stage) => {
            const completed = stage.status === "completed";
            const isNext = nextPending?.id === stage.id;
            return (
              <li key={stage.id} className={cn("flex items-start gap-3 px-4 py-3", isNext && "bg-accent/40")}>
                <Checkbox
                  className="mt-0.5"
                  checked={completed}
                  onCheckedChange={(c) => toggle(stage, Boolean(c))}
                  aria-label={completed ? `Reopen ${stage.stage_name}` : `Mark ${stage.stage_name} as completed`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground text-xs tabular-nums">{String(stage.stage_order).padStart(2, "0")}</span>
                    <p className={cn("text-sm font-medium", completed && "text-muted-foreground")}>{stage.stage_name}</p>
                    {isNext && <span className="bg-primary/10 text-primary rounded px-1.5 py-0.5 text-[11px] font-medium">Up next</span>}
                  </div>
                  {stage.description && <p className="text-muted-foreground mt-0.5 text-xs">{stage.description}</p>}
                </div>
                <div className="text-muted-foreground shrink-0 text-right text-xs">
                  {completed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Check className="size-3.5" /> {stage.completed_at && <LocalDate value={stage.completed_at} />}
                    </span>
                  ) : (
                    <span>{stage.manager?.full_name ?? "Unassigned"}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
