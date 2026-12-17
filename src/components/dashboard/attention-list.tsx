import Link from "next/link";
import { AlertOctagon, CalendarClock, Clock, PauseCircle, PartyPopper } from "lucide-react";
import { daysUntilDue } from "@/lib/domain/tasks";
import { formatDate } from "@/lib/dates";
import { PriorityBadge, SeverityBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import type { AttentionData } from "@/lib/services/dashboard";
import { TimeAgo } from "@/components/shared/time";

function Group({
  title,
  icon: Icon,
  count,
  tone,
  href,
  children,
}: {
  title: string;
  icon: typeof Clock;
  count: number;
  tone: string;
  href: string;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div>
      <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
        <h3 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
          <Icon className={`size-3.5 ${tone}`} aria-hidden /> {title}
          <span className="bg-muted text-foreground rounded px-1.5 text-[11px] font-medium tabular-nums">{count}</span>
        </h3>
        <Link href={href} className="text-primary text-xs font-medium hover:underline">
          View all
        </Link>
      </div>
      <ul className="divide-y">{children}</ul>
    </div>
  );
}

function Row({ href, title, subtitle, right }: { href: string; title: string; subtitle: React.ReactNode; right: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="hover:bg-muted/60 flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="min-w-0">
          <p className="text-foreground truncate text-sm font-medium">{title}</p>
          <p className="text-muted-foreground truncate text-xs">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">{right}</div>
      </Link>
    </li>
  );
}

/** Prioritised: critical/high blockers, then overdue work, then follow-ups due this week, then paused clients. */
export function AttentionList({ data }: { data: AttentionData }) {
  const empty = !data.overdueTasks.length && !data.upcomingFollowUps.length && !data.urgentBlockers.length && !data.onHoldClients.length;
  if (empty) {
    return (
      <EmptyState
        compact
        icon={PartyPopper}
        title="Nothing needs attention"
        description="No overdue tasks, urgent blockers or follow-ups due this week."
      />
    );
  }
  return (
    <div className="divide-y pb-1">
      <Group
        title="Urgent blockers"
        icon={AlertOctagon}
        tone="text-red-600"
        count={data.urgentBlockers.length}
        href="/tasks/blockers?status=unresolved"
      >
        {data.urgentBlockers.map((b) => (
          <Row
            key={b.id}
            href={`/clients/${b.client_id}#blockers`}
            title={b.title}
            subtitle={
              <>
                {b.client?.brand_name ?? "—"} · reported <TimeAgo value={b.reported_at} />
              </>
            }
            right={<SeverityBadge severity={b.severity} />}
          />
        ))}
      </Group>
      <Group title="Overdue tasks" icon={Clock} tone="text-red-600" count={data.overdueTasks.length} href="/tasks?due=overdue">
        {data.overdueTasks.map((t) => (
          <Row
            key={t.id}
            href={`/clients/${t.client_id}#tasks`}
            title={t.title}
            subtitle={`${t.client?.brand_name ?? "—"} · ${t.manager?.full_name ?? "Unassigned"}`}
            right={
              <>
                <span className="text-xs font-medium text-red-600 tabular-nums">{Math.abs(daysUntilDue(t.due_date!))}d late</span>
                <PriorityBadge priority={t.priority} />
              </>
            }
          />
        ))}
      </Group>
      <Group
        title="Follow-ups this week"
        icon={CalendarClock}
        tone="text-violet-600"
        count={data.upcomingFollowUps.length}
        href="/tasks?category=follow_up&due=week"
      >
        {data.upcomingFollowUps.map((t) => {
          const d = daysUntilDue(t.due_date!);
          return (
            <Row
              key={t.id}
              href={`/clients/${t.client_id}#tasks`}
              title={t.title}
              subtitle={`${t.client?.brand_name ?? "—"} · ${t.manager?.full_name ?? "Unassigned"}`}
              right={
                <span className="text-muted-foreground text-xs tabular-nums">
                  {d === 0 ? "Today" : d === 1 ? "Tomorrow" : formatDate(t.due_date, "EEE d MMM")}
                </span>
              }
            />
          );
        })}
      </Group>
      <Group title="On hold" icon={PauseCircle} tone="text-amber-600" count={data.onHoldClients.length} href="/clients?status=on_hold">
        {data.onHoldClients.map((c) => (
          <Row
            key={c.id}
            href={`/clients/${c.id}`}
            title={c.brand_name}
            subtitle={
              <>
                {c.manager_name ?? "Unassigned"} · updated <TimeAgo value={c.updated_at} />
              </>
            }
            right={null}
          />
        ))}
      </Group>
    </div>
  );
}
