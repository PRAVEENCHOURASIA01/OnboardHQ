"use client";

import Link from "next/link";
import { ListTodo } from "lucide-react";
import { DataTable, type AppColumnDef } from "@/components/shared/data-table";
import { CategoryBadge, OverdueBadge, PriorityBadge, TaskStatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { useQueryParams } from "@/hooks/use-query-params";
import { daysUntilDue, isOverdue } from "@/lib/domain/tasks";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Task } from "@/types/domain";
import type { TaskFormContext } from "./task-form-dialog";
import { TaskCompleteToggle, TaskRowActions } from "./task-row-actions";

function DueCell({ task }: { task: Task }) {
  if (!task.due_date) return <span className="text-muted-foreground">—</span>;
  const overdue = isOverdue(task);
  const d = daysUntilDue(task.due_date);
  return (
    <div className="flex flex-col items-start gap-0.5 whitespace-nowrap">
      <span className={cn("tabular-nums", overdue ? "font-medium text-red-600" : "text-foreground")}>{formatDate(task.due_date)}</span>
      {overdue ? (
        <OverdueBadge />
      ) : task.status !== "completed" && d >= 0 && d <= 2 ? (
        <span className="text-xs text-amber-700">{d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : "In 2 days"}</span>
      ) : null}
    </div>
  );
}

function buildColumns(context: TaskFormContext, showClient: boolean): AppColumnDef<Task>[] {
  const cols: AppColumnDef<Task>[] = [
    {
      id: "done",
      header: () => <span className="sr-only">Completed</span>,
      cell: ({ row }) => <TaskCompleteToggle task={row.original} />,
      meta: { headerClassName: "w-10", cellClassName: "w-10" },
    },
    {
      id: "title",
      header: "Task",
      cell: ({ row }) => {
        const t = row.original;
        return (
          <div className="max-w-md min-w-48">
            <div className="flex items-center gap-2">
              <span className={cn("font-medium", t.status === "completed" ? "text-muted-foreground line-through" : "text-foreground")}>
                {t.title}
              </span>
              {t.category === "follow_up" && <CategoryBadge category="follow_up" />}
            </div>
            {t.description && <p className="text-muted-foreground truncate text-xs">{t.description}</p>}
          </div>
        );
      },
    },
  ];
  if (showClient) {
    cols.push({
      id: "client",
      header: "Client",
      cell: ({ row }) =>
        row.original.client ? (
          <Link href={`/clients/${row.original.client.id}`} className="hover:text-primary whitespace-nowrap hover:underline">
            {row.original.client.brand_name}
          </Link>
        ) : (
          "—"
        ),
    });
  }
  cols.push(
    {
      id: "manager",
      header: "Assignee",
      cell: ({ row }) => (
        <span className="whitespace-nowrap">
          {row.original.manager?.full_name ?? <span className="text-muted-foreground">Unassigned</span>}
        </span>
      ),
      meta: { headerClassName: "hidden md:table-cell", cellClassName: "hidden md:table-cell" },
    },
    { id: "priority", header: "Priority", cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    { id: "due", header: "Due", cell: ({ row }) => <DueCell task={row.original} /> },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <TaskStatusBadge status={row.original.status} />,
      meta: { headerClassName: "hidden sm:table-cell", cellClassName: "hidden sm:table-cell" },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <TaskRowActions task={row.original} context={context} />,
      meta: { headerClassName: "w-10", cellClassName: "w-10 text-right" },
    },
  );
  return cols;
}

export function TasksTable({
  tasks,
  context,
  showClient = true,
  emptyTitle,
  emptyDescription,
}: {
  tasks: Task[];
  context: TaskFormContext;
  showClient?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
}) {
  const { isPending } = useQueryParams();
  return (
    <DataTable
      columns={buildColumns(context, showClient)}
      data={tasks}
      isPending={isPending}
      rowClassName={(t) => (isOverdue(t) ? "bg-red-50/30" : undefined)}
      empty={<EmptyState icon={ListTodo} title={emptyTitle} description={emptyDescription} />}
    />
  );
}
