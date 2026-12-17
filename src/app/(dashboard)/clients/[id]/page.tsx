import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getClientDetail, listClientOptions, listManagers } from "@/lib/services/clients";
import { uuid } from "@/lib/validations/common";
import { SectionCard } from "@/components/shared/section-card";
import { ClientHeader } from "@/components/clients/client-header";
import { ClientDetails } from "@/components/clients/client-details";
import { OnboardingChecklist } from "@/components/clients/onboarding-checklist";
import { NotesPanel } from "@/components/clients/notes-panel";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { TasksTable } from "@/components/tasks/tasks-table";
import { NewTaskButton } from "@/components/tasks/new-task-button";
import { BlockersTable } from "@/components/blockers/blockers-table";
import { NewBlockerButton } from "@/components/blockers/new-blocker-button";

export async function generateMetadata({ params }: PageProps<"/clients/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!uuid.safeParse(id).success) return { title: "Client" };
  const detail = await getClientDetail(id);
  return { title: detail?.client.brand_name ?? "Client" };
}

export default async function ClientPage({ params }: PageProps<"/clients/[id]">) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();

  const [user, detail, managers, clients] = await Promise.all([requireUser(), getClientDetail(id), listManagers(), listClientOptions()]);
  if (!detail) notFound();

  const { client, stages, tasks, blockers, notes, activity } = detail;
  const context = { clients, managers, currentUserId: user.id };
  const pendingStages = stages.filter((s) => s.status !== "completed").length;
  const openTasks = tasks.filter((t) => t.status !== "completed").length;
  const openBlockers = blockers.filter((b) => b.status !== "resolved").length;

  return (
    <div className="grid grid-cols-1 gap-5">
      <ClientHeader client={client} managers={managers} pendingStages={pendingStages} openBlockers={openBlockers} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="grid min-w-0 grid-cols-1 content-start gap-5 xl:col-span-2">
          <SectionCard
            title="Onboarding checklist"
            description="Tick off stages as they are completed. Progress is calculated from this list."
          >
            <OnboardingChecklist stages={stages} />
          </SectionCard>

          <SectionCard
            id="tasks"
            title="Tasks & follow-ups"
            description={`${openTasks} open · ${tasks.length - openTasks} completed`}
            actions={
              <>
                <NewTaskButton context={context} clientId={client.id} category="follow_up" variant="outline" size="sm" />
                <NewTaskButton context={context} clientId={client.id} size="sm" />
              </>
            }
            className="scroll-mt-20 overflow-hidden"
          >
            <TasksTable
              tasks={tasks}
              context={context}
              showClient={false}
              emptyTitle="No tasks for this client"
              emptyDescription="Create a task or schedule a follow-up to keep things moving."
            />
          </SectionCard>

          <SectionCard
            id="blockers"
            title="Blockers"
            description={`${openBlockers} unresolved · ${blockers.length - openBlockers} resolved`}
            actions={<NewBlockerButton context={context} clientId={client.id} variant="outline" size="sm" />}
            className="scroll-mt-20 overflow-hidden"
          >
            <BlockersTable
              blockers={blockers}
              context={context}
              showClient={false}
              emptyTitle="No blockers"
              emptyDescription="Report anything preventing this onboarding from progressing."
            />
          </SectionCard>
        </div>

        <div className="grid min-w-0 grid-cols-1 content-start gap-5">
          <SectionCard title="Client overview">
            <ClientDetails client={client} />
          </SectionCard>
          <SectionCard title="Internal notes">
            <NotesPanel clientId={client.id} notes={notes} currentUserId={user.id} />
          </SectionCard>
          <SectionCard title="Activity timeline" bodyClassName="max-h-[520px] overflow-y-auto">
            <ActivityFeed items={activity} />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
