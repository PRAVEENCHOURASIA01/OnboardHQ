"use server";

import { revalidatePath } from "next/cache";
import { taskFormSchema, taskStatusSchema } from "@/lib/validations/task";
import { emptyToNull, uuid } from "@/lib/validations/common";
import { fail, fromDbError, fromZodError, ok, type ActionResult } from "@/lib/action-result";
import { getActionContext, UNAUTHENTICATED } from "./context";

function revalidateTaskViews(clientId?: string | null) {
  revalidatePath("/tasks", "layout");
  revalidatePath("/overview", "layout");
  revalidatePath("/clients");
  if (clientId) revalidatePath(`/clients/${clientId}`);
}

function toRow(v: ReturnType<typeof taskFormSchema.parse>) {
  return {
    title: v.title,
    description: emptyToNull(v.description),
    client_id: v.client_id,
    category: v.category,
    priority: v.priority,
    status: v.status,
    assigned_manager_id: emptyToNull(v.assigned_manager_id),
    due_date: emptyToNull(v.due_date),
  };
}

export async function createTaskAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = taskFormSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { data, error } = await ctx.supabase.from("tasks").insert(toRow(parsed.data)).select("id").single();
  if (error) return fromDbError(error, "Could not create the task.");

  revalidateTaskViews(parsed.data.client_id);
  return ok({ id: data.id }, parsed.data.category === "follow_up" ? "Follow-up scheduled." : "Task created.");
}

export async function updateTaskAction(taskId: string, input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(taskId).success) return fail("Invalid task.");
  const parsed = taskFormSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { data, error } = await ctx.supabase.from("tasks").update(toRow(parsed.data)).eq("id", taskId).select("client_id").maybeSingle();
  if (error) return fromDbError(error, "Could not update the task.");
  if (!data) return fail("Task not found. It may have been deleted.");

  revalidateTaskViews(data.client_id);
  return ok(undefined, "Task saved.");
}

export async function setTaskStatusAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = taskStatusSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { data, error } = await ctx.supabase
    .from("tasks")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.task_id)
    .select("client_id, title")
    .maybeSingle();
  if (error) return fromDbError(error, "Could not update the task.");
  if (!data) return fail("Task not found. It may have been deleted.");

  revalidateTaskViews(data.client_id);
  return ok(undefined, parsed.data.status === "completed" ? `Completed "${data.title}".` : "Task updated.");
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(taskId).success) return fail("Invalid task.");

  const { data, error } = await ctx.supabase.from("tasks").delete().eq("id", taskId).select("client_id").maybeSingle();
  if (error) return fromDbError(error, "Could not delete the task.");
  if (!data) return fail("Task not found. It may have been deleted.");

  revalidateTaskViews(data.client_id);
  return ok(undefined, "Task deleted.");
}
