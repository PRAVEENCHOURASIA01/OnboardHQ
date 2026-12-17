"use client";

import { useState, useTransition, type TransitionStartFunction } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { AppSelect } from "@/components/shared/app-select";
import { blockerFormSchema, type BlockerFormInput, type BlockerFormValues } from "@/lib/validations/blocker";
import { createBlockerAction, updateBlockerAction } from "@/lib/actions/blockers";
import { BLOCKER_SEVERITIES, SEVERITY_LABELS } from "@/lib/domain/blockers";
import type { Blocker } from "@/types/domain";
import type { TaskFormContext } from "@/components/tasks/task-form-dialog";

function defaults(ctx: TaskFormContext, blocker?: Blocker, clientId?: string): BlockerFormInput {
  return {
    title: blocker?.title ?? "",
    description: blocker?.description ?? "",
    client_id: blocker?.client_id ?? clientId ?? "",
    severity: blocker?.severity ?? "medium",
    status: blocker?.status === "in_progress" ? "in_progress" : "open",
    assigned_manager_id: blocker ? (blocker.assigned_manager_id ?? "") : ctx.currentUserId,
  };
}

function BlockerFormDialogBody({
  pending,
  startTransition,
  onOpenChange,
  context,
  blocker,
  clientId,
}: {
  pending: boolean;
  startTransition: TransitionStartFunction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: TaskFormContext;
  blocker?: Blocker;
  clientId?: string;
}) {
  const isEdit = Boolean(blocker);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<BlockerFormInput, unknown, BlockerFormValues>({
    resolver: zodResolver(blockerFormSchema),
    defaultValues: defaults(context, blocker, clientId),
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = isEdit ? await updateBlockerAction(blocker!.id, values) : await createBlockerAction(values);
      if (!result.ok) {
        setFormError(result.error);
        Object.entries(result.fieldErrors ?? {}).forEach(([k, message]) => form.setError(k as keyof BlockerFormInput, { message }));
        return;
      }
      toast.success(result.message);
      onOpenChange(false);
    });
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit blocker" : "Report a blocker"}</DialogTitle>
        <DialogDescription>Something preventing this onboarding from moving forward.</DialogDescription>
      </DialogHeader>
      <form id="blocker-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {formError && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border px-3 py-2 text-sm sm:col-span-2"
          >
            {formError}
          </p>
        )}
        <FormField id="blocker-title" label="Title" required error={errors.title?.message} className="sm:col-span-2">
          <Input
            id="blocker-title"
            autoFocus
            aria-invalid={!!errors.title || undefined}
            placeholder="e.g. Waiting on payment gateway credentials"
            {...form.register("title")}
          />
        </FormField>
        <FormField id="blocker-client_id" label="Client" required error={errors.client_id?.message}>
          <Controller
            control={form.control}
            name="client_id"
            render={({ field }) => (
              <AppSelect
                id="blocker-client_id"
                value={field.value}
                onValueChange={field.onChange}
                invalid={!!errors.client_id}
                options={context.clients.map((c) => ({ value: c.id, label: c.brand_name }))}
              />
            )}
          />
        </FormField>
        <FormField id="blocker-severity" label="Severity" error={errors.severity?.message}>
          <Controller
            control={form.control}
            name="severity"
            render={({ field }) => (
              <AppSelect
                id="blocker-severity"
                value={field.value}
                onValueChange={field.onChange}
                options={BLOCKER_SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))}
              />
            )}
          />
        </FormField>
        <FormField id="blocker-assigned_manager_id" label="Owner" error={errors.assigned_manager_id?.message}>
          <Controller
            control={form.control}
            name="assigned_manager_id"
            render={({ field }) => (
              <AppSelect
                id="blocker-assigned_manager_id"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                emptyLabel="Unassigned"
                options={context.managers.map((m) => ({ value: m.id, label: m.full_name }))}
              />
            )}
          />
        </FormField>
        <FormField id="blocker-status" label="Status" error={errors.status?.message}>
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <AppSelect
                id="blocker-status"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: "open", label: "Open" },
                  { value: "in_progress", label: "In Progress" },
                ]}
              />
            )}
          />
        </FormField>
        <FormField id="blocker-description" label="Description" error={errors.description?.message} className="sm:col-span-2">
          <Textarea
            id="blocker-description"
            rows={3}
            placeholder="What is blocked, and what is needed to unblock it?"
            {...form.register("description")}
          />
        </FormField>
      </form>
      <DialogFooter>
        <Button variant="outline" type="button" onClick={() => onOpenChange(false)} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" form="blocker-form" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {isEdit ? "Save changes" : "Report blocker"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** The form mounts only while open, so every opening starts from fresh values. */
export function BlockerFormDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: TaskFormContext;
  blocker?: Blocker;
  clientId?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={props.open} onOpenChange={(o) => !pending && props.onOpenChange(o)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {props.open && <BlockerFormDialogBody {...props} pending={pending} startTransition={startTransition} />}
      </DialogContent>
    </Dialog>
  );
}
