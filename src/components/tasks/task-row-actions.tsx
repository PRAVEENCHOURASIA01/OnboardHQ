"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Circle, MoreHorizontal, Pencil, PlayCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteTaskAction, setTaskStatusAction } from "@/lib/actions/tasks";
import type { TaskStatus } from "@/lib/domain/tasks";
import type { Task } from "@/types/domain";
import { TaskFormDialog, type TaskFormContext } from "./task-form-dialog";

async function changeStatus(taskId: string, status: TaskStatus) {
  const result = await setTaskStatusAction({ task_id: taskId, status });
  if (result.ok) toast.success(result.message);
  else toast.error(result.error);
}

/** Checkbox to complete / reopen a task in one click. */
export function TaskCompleteToggle({ task }: { task: Task }) {
  const [pending, startTransition] = useTransition();
  const done = task.status === "completed";
  return (
    <Checkbox
      checked={done}
      disabled={pending}
      aria-label={done ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
      onCheckedChange={(checked) => startTransition(() => changeStatus(task.id, checked ? "completed" : "todo"))}
    />
  );
}

export function TaskRowActions({ task, context }: { task: Task; context: TaskFormContext }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [, startTransition] = useTransition();
  const set = (s: TaskStatus) => startTransition(() => changeStatus(task.id, s));

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${task.title}`} />}>
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <Pencil /> Edit
          </DropdownMenuItem>
          {task.status !== "completed" && (
            <DropdownMenuItem onClick={() => set("completed")}>
              <CheckCircle2 /> Mark completed
            </DropdownMenuItem>
          )}
          {task.status === "todo" && (
            <DropdownMenuItem onClick={() => set("in_progress")}>
              <PlayCircle /> Start progress
            </DropdownMenuItem>
          )}
          {task.status !== "todo" && (
            <DropdownMenuItem onClick={() => set("todo")}>
              <Circle /> Move to To Do
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TaskFormDialog open={editOpen} onOpenChange={setEditOpen} context={context} task={task} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this task?"
        description={`"${task.title}" will be permanently removed. This cannot be undone.`}
        onConfirm={async () => {
          const result = await deleteTaskAction(task.id);
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
          return result.ok;
        }}
      />
    </>
  );
}
