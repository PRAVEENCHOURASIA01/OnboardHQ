"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, MoreHorizontal, PauseCircle, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/shared/badges";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteClientAction } from "@/lib/actions/clients";
import type { ClientRow, Manager } from "@/types/domain";
import { ClientFormDialog } from "./client-form-dialog";
import { StatusMenu } from "./status-menu";
import { TimeAgo } from "@/components/shared/time";

export function ClientHeader({
  client,
  managers,
  pendingStages,
  openBlockers,
}: {
  client: ClientRow;
  managers: Manager[];
  pendingStages: number;
  openBlockers: number;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="grid gap-4">
      <Link href="/clients" className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-sm">
        <ChevronLeft className="size-4" /> Clients
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight">{client.brand_name}</h1>
            <StatusBadge status={client.onboarding_status} />
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {client.business_type ?? "E-commerce brand"} · managed by {client.manager_name ?? "nobody yet"} · updated{" "}
            <TimeAgo value={client.updated_at} />
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Edit
          </Button>
          <StatusMenu clientId={client.id} status={client.onboarding_status} pendingStages={pendingStages} />
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="More client actions" />}>
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 /> Delete client
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {client.onboarding_status === "on_hold" && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <PauseCircle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-medium">This onboarding is on hold.</p>
            <p className="text-red-700/90">
              {openBlockers > 0 ? `${openBlockers} unresolved blocker${openBlockers > 1 ? "s" : ""} below. ` : ""}Resume it from “Update
              status” once work can continue.
            </p>
          </div>
        </div>
      )}

      <ClientFormDialog open={editOpen} onOpenChange={setEditOpen} managers={managers} client={client} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${client.brand_name}?`}
        description="This permanently deletes the client with its checklist, tasks, blockers, notes and activity history. This cannot be undone."
        confirmLabel="Delete client"
        onConfirm={async () => {
          const result = await deleteClientAction(client.id);
          if (!result.ok) {
            toast.error(result.error);
            return false;
          }
          toast.success(result.message);
          router.push("/clients");
          return true;
        }}
      />
    </div>
  );
}
