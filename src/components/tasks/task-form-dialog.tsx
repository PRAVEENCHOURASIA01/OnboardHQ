"use client";

import { useState, useTransition, type TransitionStartFunction } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { AppSelect } from "@/components/shared/app-select";
import { taskFormSchema, type TaskFormInput, type TaskFormValues } from "@/lib/validations/task";
import { createTaskAction, updateTaskAction } from "@/lib/actions/tasks";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskCategory,
} from "@/lib/domain/tasks";
import type { ClientOption, Manager, Task } from "@/types/domain";

export interface TaskFormContext {
  clients: ClientOption[];
  managers: Manager[];
  currentUserId: string;
}

function defaults(ctx: TaskFormContext, task?: Task, preset?: { clientId?: string; category?: TaskCategory }): TaskFormInput {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    client_id: task?.client_id ?? preset?.clientId ?? "",
    category: task?.category ?? preset?.category ?? "task",
    priority: task?.priority ?? "medium",
    status: task?.status ?? "todo",
    assigned_manager_id: task ? (task.assigned_manager_id ?? "") : ctx.currentUserId,
    due_date: task?.due_date ?? "",
  };
}

function TaskFormDialogBody({
  pending,
  startTransition,
  onOpenChange,
  context,
  task,
  preset,
}: {
  pending: boolean;
  startTransition: TransitionStartFunction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: TaskFormContext;
  task?: Task;
  preset?: { clientId?: string; category?: TaskCategory };
}) {
  const isEdit = Boolean(task);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: defaults(context, task, preset),
  });
  const { errors } = form.formState;
  const category = useWatch({ control: form.control, name: "category" });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = isEdit ? await updateTaskAction(task!.id, values) : await createTaskAction(values);
      if (!result.ok) {
        setFormError(result.error);
        Object.entries(result.fieldErrors ?? {}).forEach(([k, message]) => form.setError(k as keyof TaskFormInput, { message }));
        return;
      }
      toast.success(result.message);
      onOpenChange(false);
    });
  });

  const sel = (
    name: "client_id" | "category" | "priority" | "status" | "assigned_manager_id",
    options: { value: string; label: string }[],
    emptyLabel?: string,
  ) => (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <AppSelect
          id={`task-${name}`}
          value={field.value ?? ""}
          onValueChange={field.onChange}
          options={options}
          emptyLabel={emptyLabel}
          invalid={!!errors[name]}
          placeholder="Select…"
        />
      )}
    />
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit task" : category === "follow_up" ? "Schedule follow-up" : "New task"}</DialogTitle>
        <DialogDescription>
          {category === "follow_up"
            ? "Follow-ups need a due date and an owner so they surface on the dashboard."
            : "Track a piece of onboarding work for a client."}
        </DialogDescription>
      </DialogHeader>
      <form id="task-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {formError && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border px-3 py-2 text-sm sm:col-span-2"
          >
            {formError}
          </p>
        )}
        <FormField id="task-title" label="Title" required error={errors.title?.message} className="sm:col-span-2">
          <Input
            id="task-title"
            autoFocus
            aria-invalid={!!errors.title || undefined}
            placeholder={category === "follow_up" ? "e.g. Chase catalogue CSV" : "e.g. Configure shipping zones"}
            {...form.register("title")}
          />
        </FormField>
        <FormField id="task-client_id" label="Client" required error={errors.client_id?.message}>
          {sel(
            "client_id",
            context.clients.map((c) => ({ value: c.id, label: c.brand_name })),
          )}
        </FormField>
        <FormField id="task-category" label="Type" error={errors.category?.message}>
          {sel(
            "category",
            TASK_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
          )}
        </FormField>
        <FormField
          id="task-assigned_manager_id"
          label="Assigned manager"
          required={category === "follow_up"}
          error={errors.assigned_manager_id?.message}
        >
          {sel(
            "assigned_manager_id",
            context.managers.map((m) => ({ value: m.id, label: m.full_name })),
            "Unassigned",
          )}
        </FormField>
        <FormField id="task-due_date" label="Due date" required={category === "follow_up"} error={errors.due_date?.message}>
          <Input id="task-due_date" type="date" aria-invalid={!!errors.due_date || undefined} {...form.register("due_date")} />
        </FormField>
        <FormField id="task-priority" label="Priority" error={errors.priority?.message}>
          {sel(
            "priority",
            TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] })),
          )}
        </FormField>
        <FormField id="task-status" label="Status" error={errors.status?.message}>
          {sel(
            "status",
            TASK_STATUSES.map((s) => ({ value: s, label: TASK_STATUS_LABELS[s] })),
          )}
        </FormField>
        <FormField id="task-description" label="Description" error={errors.description?.message} className="sm:col-span-2">
          <Textarea id="task-description" rows={3} placeholder="Optional details" {...form.register("description")} />
        </FormField>
      </form>
      <DialogFooter>
        <Button variant="outline" type="button" onClick={() => onOpenChange(false)} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" form="task-form" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {isEdit ? "Save changes" : category === "follow_up" ? "Schedule follow-up" : "Create task"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** The form mounts only while open, so every opening starts from fresh values. */
export function TaskFormDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: TaskFormContext;
  task?: Task;
  preset?: { clientId?: string; category?: TaskCategory };
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={props.open} onOpenChange={(o) => !pending && props.onOpenChange(o)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {props.open && <TaskFormDialogBody {...props} pending={pending} startTransition={startTransition} />}
      </DialogContent>
    </Dialog>
  );
}
