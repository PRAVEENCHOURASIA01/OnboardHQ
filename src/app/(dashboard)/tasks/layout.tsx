import { PageHeader } from "@/components/shared/page-header";
import { RouteTabs } from "@/components/shared/route-tabs";

export default function TasksLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Tasks" description="Daily onboarding work, follow-ups and the blockers holding clients back." />
      <RouteTabs
        tabs={[
          { href: "/tasks", label: "Tasks & follow-ups" },
          { href: "/tasks/blockers", label: "Blockers" },
        ]}
      />
      {children}
    </div>
  );
}
