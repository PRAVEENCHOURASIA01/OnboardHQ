import type { Metadata } from "next";
import { AlertTriangle, BarChart3, CheckCircle2, Clock, Percent, Rocket, Timer } from "lucide-react";
import { getDashboardMetrics, getOnboardingTrend } from "@/lib/services/dashboard";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { StatusChart } from "@/components/dashboard/status-chart";
import { TasksChart } from "@/components/dashboard/tasks-chart";
import { SectionCard } from "@/components/shared/section-card";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata: Metadata = { title: "Analytics" };

const DEFINITIONS = [
  ["Clients onboarded", "Clients whose status is Completed."],
  ["Active onboardings", "All clients not yet Completed (including On Hold)."],
  ["Completion rate", "Completed clients ÷ all clients × 100."],
  ["Avg. onboarding duration", "Mean of (completion date − start date) in days, over completed clients."],
  ["Overdue tasks", "Tasks not completed whose due date is before today."],
  ["Open blockers", "Blockers with status Open or In Progress."],
  ["Active at month end", "Clients started on or before the month's end and not completed by then."],
] as const;

export default async function AnalyticsPage() {
  const [m, trend] = await Promise.all([getDashboardMetrics(), getOnboardingTrend(12)]);

  if (m.total_clients === 0) {
    return (
      <SectionCard>
        <EmptyState
          icon={BarChart3}
          title="No data to analyse yet"
          description="Analytics are calculated from real client, task and blocker records. Add clients to see trends here."
        />
      </SectionCard>
    );
  }

  const tasksTotal = m.tasks_completed + m.tasks_pending;
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Clients onboarded"
          value={m.completed_onboardings}
          icon={CheckCircle2}
          tone="success"
          hint={`of ${m.total_clients} clients`}
        />
        <KpiCard label="Active onboardings" value={m.active_onboardings} icon={Rocket} hint={`${m.on_hold} on hold`} />
        <KpiCard
          label="Completion rate"
          value={m.completion_rate === null ? "—" : `${m.completion_rate}%`}
          icon={Percent}
          hint="Completed ÷ all clients"
        />
        <KpiCard
          label="Avg. onboarding duration"
          value={m.avg_onboarding_days === null ? "—" : `${m.avg_onboarding_days}d`}
          icon={Timer}
          hint={m.avg_onboarding_days === null ? "No completed clients yet" : "Start → completion"}
        />
        <KpiCard
          label="Overdue tasks"
          value={m.overdue_tasks}
          icon={Clock}
          tone={m.overdue_tasks ? "danger" : "default"}
          hint={`${m.tasks_pending} open in total`}
        />
        <KpiCard
          label="Open blockers"
          value={m.open_blockers}
          icon={AlertTriangle}
          tone={m.open_blockers ? "warning" : "default"}
          hint="Open or in progress"
        />
      </div>

      <SectionCard
        title="Onboardings over time"
        description="Last 12 months · clients active at month end vs onboardings completed in the month"
      >
        <TrendChart data={trend} height={280} />
      </SectionCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard title="Clients by onboarding status">
          <StatusChart pipeline={m.pipeline} />
        </SectionCard>
        <SectionCard
          title="Completed vs pending tasks"
          description={
            tasksTotal
              ? `${m.tasks_completed} of ${tasksTotal} tasks completed (${Math.round((m.tasks_completed / tasksTotal) * 100)}%)`
              : "No tasks yet"
          }
        >
          {tasksTotal ? <TasksChart byPriority={m.tasks_by_priority} /> : <EmptyState compact icon={BarChart3} title="No tasks yet" />}
        </SectionCard>
      </div>

      <SectionCard
        title="How these metrics are calculated"
        description="Every figure is computed live in PostgreSQL from the underlying records."
      >
        <dl className="grid gap-x-8 gap-y-3 p-4 text-sm sm:grid-cols-2">
          {DEFINITIONS.map(([term, def]) => (
            <div key={term}>
              <dt className="text-foreground font-medium">{term}</dt>
              <dd className="text-muted-foreground">{def}</dd>
            </div>
          ))}
        </dl>
      </SectionCard>
    </div>
  );
}
