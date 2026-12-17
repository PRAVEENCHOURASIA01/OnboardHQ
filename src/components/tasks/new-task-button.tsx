"use client";

import { useState } from "react";
import { CalendarPlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TaskCategory } from "@/lib/domain/tasks";
import { TaskFormDialog, type TaskFormContext } from "./task-form-dialog";

export function NewTaskButton({
  context,
  clientId,
  category = "task",
  variant = "default",
  size = "default",
}: {
  context: TaskFormContext;
  clientId?: string;
  category?: TaskCategory;
  variant?: "default" | "outline";
  size?: "default" | "sm";
}) {
  const [open, setOpen] = useState(false);
  const Icon = category === "follow_up" ? CalendarPlus : Plus;
  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        disabled={context.clients.length === 0}
        title={context.clients.length === 0 ? "Add a client first" : undefined}
      >
        <Icon /> {category === "follow_up" ? "Follow-up" : "New task"}
      </Button>
      <TaskFormDialog open={open} onOpenChange={setOpen} context={context} preset={{ clientId, category }} />
    </>
  );
}
