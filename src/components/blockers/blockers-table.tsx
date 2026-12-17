"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { DataTable, type AppColumnDef } from "@/components/shared/data-table";
import { BlockerStatusBadge, SeverityBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { useQueryParams } from "@/hooks/use-query-params";
import { cn } from "@/lib/utils";
import type { Blocker } from "@/types/domain";
import type { TaskFormContext } from "@/components/tasks/task-form-dialog";
import { BlockerRowActions } from "./blocker-row-actions";
import { TimeAgo, LocalDate } from "@/components/shared/time";

function buildColumns(context: TaskFormContext, showClient: boolean): AppColumnDef<Blocker>[] {
  const cols: AppColumnDef<Blocker>[] = [
    {
      id: "title",
      header: "Blocker",
      cell: ({ row }) => {
        const b = row.original;
        return (
          <div className="max-w-lg min-w-56">
            <p className={cn("font-medium", b.status === "resolved" ? "text-muted-foreground" : "text-foreground")}>{b.title}</p>
            {b.status === "resolved" && b.resolution_notes ? (
              <p className="text-xs text-emerald-700">
                <span className="font-medium">Resolved {b.resolved_at && <LocalDate value={b.resolved_at} />}:</span> {b.resolution_notes}
              </p>
            ) : (
              b.description && <p className="text-muted-foreground line-clamp-2 text-xs">{b.description}</p>
            )}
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
          <Link href={`/clients/${row.original.client.id}#blockers`} className="hover:text-primary whitespace-nowrap hover:underline">
            {row.original.client.brand_name}
          </Link>
        ) : (
          "—"
        ),
    });
  }
  cols.push(
    { id: "severity", header: "Severity", cell: ({ row }) => <SeverityBadge severity={row.original.severity} /> },
    { id: "status", header: "Status", cell: ({ row }) => <BlockerStatusBadge status={row.original.status} /> },
    {
      id: "owner",
      header: "Owner",
      cell: ({ row }) => (
        <span className="whitespace-nowrap">
          {row.original.manager?.full_name ?? <span className="text-muted-foreground">Unassigned</span>}
        </span>
      ),
      meta: { headerClassName: "hidden lg:table-cell", cellClassName: "hidden lg:table-cell" },
    },
    {
      id: "reported",
      header: "Reported",
      cell: ({ row }) => <TimeAgo value={row.original.reported_at} className="text-muted-foreground text-xs whitespace-nowrap" />,
      meta: { headerClassName: "hidden md:table-cell", cellClassName: "hidden md:table-cell" },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <BlockerRowActions blocker={row.original} context={context} />,
      meta: { cellClassName: "text-right" },
    },
  );
  return cols;
}

export function BlockersTable({
  blockers,
  context,
  showClient = true,
  emptyTitle,
  emptyDescription,
}: {
  blockers: Blocker[];
  context: TaskFormContext;
  showClient?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
}) {
  const { isPending } = useQueryParams();
  return (
    <DataTable
      columns={buildColumns(context, showClient)}
      data={blockers}
      isPending={isPending}
      rowClassName={(b) => (b.status !== "resolved" && b.severity === "critical" ? "bg-red-50/40" : undefined)}
      empty={<EmptyState icon={ShieldCheck} title={emptyTitle} description={emptyDescription} />}
    />
  );
}
