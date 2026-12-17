import { PageHeader } from "@/components/shared/page-header";
import { RouteTabs } from "@/components/shared/route-tabs";

export default function OverviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Overview" description="Where every onboarding stands, and what needs your attention today." />
      <RouteTabs
        tabs={[
          { href: "/overview", label: "Dashboard" },
          { href: "/overview/analytics", label: "Analytics" },
        ]}
      />
      {children}
    </div>
  );
}
