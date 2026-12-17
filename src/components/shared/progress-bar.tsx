import { cn } from "@/lib/utils";

export function ProgressBar({ value, className, showLabel = true }: { value: number; className?: string; showLabel?: boolean }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const color = pct === 100 ? "bg-success" : "bg-primary";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className="bg-muted h-1.5 w-full min-w-12 overflow-hidden rounded-full"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Onboarding progress"
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${pct}%` }} />
      </div>
      {showLabel && <span className="text-muted-foreground w-9 shrink-0 text-right text-xs tabular-nums">{pct}%</span>}
    </div>
  );
}
