"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, CircleDot, MoreHorizontal, Pencil, PlayCircle, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteBlockerAction, setBlockerStatusAction } from "@/lib/actions/blockers";
import type { Blocker } from "@/types/domain";
import type { TaskFormContext } from "@/components/tasks/task-form-dialog";
import { BlockerFormDialog } from "./blocker-form-dialog";
import { ResolveBlockerDialog } from "./resolve-blocker-dialog";

export function BlockerRowActions({ blocker, context }: { blocker: Blocker; context: TaskFormContext }) {
  const [editOpen, setEditOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [, startTransition] = useTransition();
  const resolved = blocker.status === "resolved";

  const setStatus = (status: "open" | "in_progress") =>
    startTransition(async () => {
      const result = await setBlockerStatusAction({ blocker_id: blocker.id, status });
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });

  return (
    <div className="flex items-center justify-end gap-1">
      {!resolved && (
        <Button variant="outline" size="sm" onClick={() => setResolveOpen(true)}>
          <CheckCircle2 /> Resolve
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${blocker.title}`} />}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {!resolved && (
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil /> Edit
            </DropdownMenuItem>
          )}
          {blocker.status === "open" && (
            <DropdownMenuItem onClick={() => setStatus("in_progress")}>
              <PlayCircle /> Mark in progress
            </DropdownMenuItem>
          )}
          {blocker.status === "in_progress" && (
            <DropdownMenuItem onClick={() => setStatus("open")}>
              <CircleDot /> Move back to open
            </DropdownMenuItem>
          )}
          {resolved && (
            <DropdownMenuItem onClick={() => setStatus("open")}>
              <RotateCcw /> Reopen
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <BlockerFormDialog open={editOpen} onOpenChange={setEditOpen} context={context} blocker={blocker} />
      <ResolveBlockerDialog blocker={blocker} open={resolveOpen} onOpenChange={setResolveOpen} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this blocker?"
        description="Deleting removes the blocker record entirely. To keep history, resolve it instead. This cannot be undone."
        onConfirm={async () => {
          const result = await deleteBlockerAction(blocker.id);
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
          return result.ok;
        }}
      />
    </div>
  );
}
