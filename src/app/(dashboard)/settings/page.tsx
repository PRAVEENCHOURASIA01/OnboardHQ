import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { listManagers } from "@/lib/services/clients";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "@/lib/services/shared";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { ProfileForm } from "@/components/settings/profile-form";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const [user, team, templates] = await Promise.all([
    requireUser(),
    listManagers(),
    supabase
      .from("onboarding_stage_templates")
      .select("stage_order, stage_name, description")
      .order("stage_order")
      .then((r) => unwrap(r, "checklist template")),
  ]);

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Settings" description="Your profile, your team and the default onboarding checklist." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard title="Your profile" description="How you appear to teammates across the hub.">
          <ProfileForm fullName={user.fullName} email={user.email} />
        </SectionCard>
        <SectionCard
          title="Onboarding team"
          description={`${team.length} member${team.length === 1 ? "" : "s"} · everyone shares access to all clients`}
        >
          <ul className="divide-y">
            {team.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-2.5">
                <Avatar className="size-8 border">
                  <AvatarFallback className="bg-accent text-accent-foreground text-xs font-semibold">
                    {initials(m.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {m.full_name} {m.id === user.id && <span className="text-muted-foreground text-xs font-normal">(you)</span>}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">{m.email}</p>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
      <SectionCard
        title="Default onboarding checklist"
        description="Every new client automatically receives these stages. Defined in the database (onboarding_stage_templates)."
      >
        <ol className="grid gap-x-6 sm:grid-cols-2">
          {templates.map((t) => (
            <li key={t.stage_order} className="flex gap-3 border-b px-4 py-3 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0">
              <span className="bg-accent text-accent-foreground mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                {t.stage_order}
              </span>
              <div>
                <p className="text-sm font-medium">{t.stage_name}</p>
                <p className="text-muted-foreground text-xs">{t.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  );
}
