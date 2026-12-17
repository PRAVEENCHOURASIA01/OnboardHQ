import Link from "next/link";
import { CLIENT_STATUSES, STATUS_LABELS, type ClientStatus } from "@/lib/domain/status";
import { STATUS_DOT } from "@/components/shared/badges";
import { cn } from "@/lib/utils";

/** Clients per onboarding status: one proportional bar plus a linked count list. */
export function Pipeline({ counts }: { counts: Record<ClientStatus, number> }) {
  const total = CLIENT_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  return (
    <div className="p-4">
      <div className="bg-muted flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {total > 0 &&
          CLIENT_STATUSES.filter((s) => counts[s] > 0).map((s) => (
            <div
              key={s}
              className={cn("h-full first:rounded-l-full last:rounded-r-full", STATUS_DOT[s])}
              style={{ width: `${(counts[s] / total) * 100}%` }}
            />
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
        {CLIENT_STATUSES.map((s) => (
          <li key={s}>
            <Link
              href={`/clients?status=${s}`}
              className="hover:bg-muted flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[s])} aria-hidden />
                <span className="text-muted-foreground truncate">{STATUS_LABELS[s]}</span>
              </span>
              <span className="font-medium tabular-nums">{counts[s]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
