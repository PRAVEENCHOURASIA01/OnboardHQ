import { cn } from "@/lib/utils";

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-lg shadow-sm">
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4 12.5 9 17.5 20 6.5" />
        </svg>
      </div>
      {!compact && <span className="text-foreground text-[15px] font-semibold tracking-tight">OnboardHQ</span>}
    </div>
  );
}
