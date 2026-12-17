import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/shared/logo";
import { SidebarNav } from "@/components/shared/sidebar-nav";
import { MobileNav } from "@/components/shared/mobile-nav";
import { UserMenu } from "@/components/shared/user-menu";
import { GlobalSearch } from "@/components/shared/global-search";
import { DemoBanner } from "@/components/shared/demo-banner";
import { getDemoLogin } from "@/lib/demo";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  // Server-side check on every request; the proxy redirect is only optimistic.
  const user = await requireUser();

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="bg-sidebar fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r lg:flex">
        <div className="flex h-14 items-center border-b px-4">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <p className="text-muted-foreground/80 px-2.5 pb-2 text-[11px] font-medium tracking-wider uppercase">Workspace</p>
          <SidebarNav />
        </div>
        <div className="border-t p-3">
          <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.fullName}</p>
              <p className="text-muted-foreground truncate text-xs">Onboarding team</p>
            </div>
          </div>
        </div>
      </aside>

      {getDemoLogin() && <DemoBanner />}

      <header className="bg-background/85 supports-[backdrop-filter]:bg-background/70 sticky top-0 z-20 flex h-14 items-center gap-3 border-b px-4 backdrop-blur sm:px-6">
        <MobileNav />
        <Logo compact className="lg:hidden" />
        <GlobalSearch />
        <div className="ml-auto flex items-center gap-3">
          <UserMenu name={user.fullName} email={user.email} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">{children}</main>
    </div>
  );
}
