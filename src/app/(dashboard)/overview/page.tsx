import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Building2, CheckCircle2, Clock, Rocket } from "lucide-react";
import { getAttentionItems, getDashboardMetrics, getOnboardingTrend, getRecentActivity } from "@/lib/services/dashboard";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Pipeline } from "@/components/dashboard/pipeline";
import { AttentionList } from "@/components/dashboard/attention-list";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { SectionCard } from "@/components/shared/section-card";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const [metrics, trend, activity, attention] = await Promise.all([
    getDashboardMetrics(),
    getOnboardingTrend(6),
    getRecentActivity(12),
    getAttentionItems(),
  ]);

  if (metrics.total_clients === 0) {
    return (
      <SectionCard>
        <EmptyState
          icon={Building2}
          title="No clients yet"
          description="Add your first e-commerce brand to start tracking its onboarding. Its checklist is created automatically."
          action={
            <Link href="/clients?new=1" className={buttonVariants()}>
              Add your first client
            </Link>
          }
        />
      </SectionCard>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label="Total clients" value={metrics.total_clients} icon={Building2} hint="All brands in the hub" href="/clients" />
        <KpiCard
          label="Active onboardings"
          value={metrics.active_onboardings}
          icon={Rocket}
          hint={metrics.on_hold ? `${metrics.on_hold} on hold` : "None on hold"}
          href="/clients"
        />
        <KpiCard
          label="Completed"
          value={metrics.completed_onboardings}
          icon={CheckCircle2}
          tone="success"
          hint={metrics.completion_rate === null ? "—" : `${metrics.completion_rate}% completion rate`}
          href="/clients?status=completed"
        />
        <KpiCard
          label="Overdue tasks"
          value={metrics.overdue_tasks}
          icon={Clock}
          tone={metrics.overdue_tasks ? "danger" : "default"}
          hint="Open and past due date"
          href="/tasks?due=overdue"
        />
        <KpiCard
          label="Open blockers"
          value={metrics.open_blockers}
          icon={AlertTriangle}
          tone={metrics.open_blockers ? "warning" : "default"}
          hint="Open or in progress"
          href="/tasks/blockers"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="grid grid-cols-1 content-start gap-5 xl:col-span-2">
          <SectionCard title="Onboarding pipeline" description="Clients by current onboarding status">
            <Pipeline counts={metrics.pipeline} />
          </SectionCard>
          <SectionCard title="Onboarding trend" description="Last 6 months · active vs completed">
            <TrendChart data={trend} />
          </SectionCard>
        </div>
        <SectionCard
          title="Needs attention"
          description="Prioritised by urgency"
          className="self-start"
          bodyClassName="max-h-[640px] overflow-y-auto"
        >
          <AttentionList data={attention} />
        </SectionCard>
      </div>

      <SectionCard title="Recent activity" description="Latest changes across all clients">
        <ActivityFeed items={activity} showClient />
      </SectionCard>
    </div>
  );
}
