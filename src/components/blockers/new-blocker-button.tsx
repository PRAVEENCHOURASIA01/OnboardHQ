"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TaskFormContext } from "@/components/tasks/task-form-dialog";
import { BlockerFormDialog } from "./blocker-form-dialog";

export function NewBlockerButton({
  context,
  clientId,
  variant = "default",
  size = "default",
}: {
  context: TaskFormContext;
  clientId?: string;
  variant?: "default" | "outline";
  size?: "default" | "sm";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)} disabled={context.clients.length === 0}>
        <AlertTriangle /> Report blocker
      </Button>
      <BlockerFormDialog open={open} onOpenChange={setOpen} context={context} clientId={clientId} />
    </>
  );
}
