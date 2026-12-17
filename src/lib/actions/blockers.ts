"use server";

import { revalidatePath } from "next/cache";
import { blockerFormSchema, blockerStatusSchema, resolveBlockerSchema } from "@/lib/validations/blocker";
import { emptyToNull, uuid } from "@/lib/validations/common";
import { fail, fromDbError, fromZodError, ok, type ActionResult } from "@/lib/action-result";
import { getActionContext, UNAUTHENTICATED } from "./context";

function revalidateBlockerViews(clientId?: string | null) {
  revalidatePath("/tasks", "layout");
  revalidatePath("/overview", "layout");
  revalidatePath("/clients");
  if (clientId) revalidatePath(`/clients/${clientId}`);
}

export async function createBlockerAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = blockerFormSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const v = parsed.data;

  const { data, error } = await ctx.supabase
    .from("blockers")
    .insert({
      title: v.title,
      description: emptyToNull(v.description),
      client_id: v.client_id,
      severity: v.severity,
      status: v.status,
      assigned_manager_id: emptyToNull(v.assigned_manager_id),
    })
    .select("id")
    .single();
  if (error) return fromDbError(error, "Could not record the blocker.");

  revalidateBlockerViews(v.client_id);
  return ok({ id: data.id }, "Blocker recorded.");
}

export async function updateBlockerAction(blockerId: string, input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(blockerId).success) return fail("Invalid blocker.");
  const parsed = blockerFormSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const v = parsed.data;

  const { data, error } = await ctx.supabase
    .from("blockers")
    .update({
      title: v.title,
      description: emptyToNull(v.description),
      client_id: v.client_id,
      severity: v.severity,
      status: v.status,
      assigned_manager_id: emptyToNull(v.assigned_manager_id),
    })
    .eq("id", blockerId)
    .neq("status", "resolved")
    .select("client_id")
    .maybeSingle();
  if (error) return fromDbError(error, "Could not update the blocker.");
  if (!data) return fail("Blocker not found, or it is already resolved.");

  revalidateBlockerViews(data.client_id);
  return ok(undefined, "Blocker updated.");
}

export async function setBlockerStatusAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = blockerStatusSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { data, error } = await ctx.supabase
    .from("blockers")
    .update({ status: parsed.data.status, resolution_notes: null })
    .eq("id", parsed.data.blocker_id)
    .select("client_id")
    .maybeSingle();
  if (error) return fromDbError(error, "Could not update the blocker.");
  if (!data) return fail("Blocker not found.");

  revalidateBlockerViews(data.client_id);
  return ok(undefined, parsed.data.status === "open" ? "Blocker reopened." : "Blocker marked in progress.");
}

/** Resolution notes are mandatory — also enforced by a CHECK constraint. */
export async function resolveBlockerAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = resolveBlockerSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { data, error } = await ctx.supabase
    .from("blockers")
    .update({ status: "resolved", resolution_notes: parsed.data.resolution_notes })
    .eq("id", parsed.data.blocker_id)
    .neq("status", "resolved")
    .select("client_id, title")
    .maybeSingle();
  if (error) return fromDbError(error, "Could not resolve the blocker.");
  if (!data) return fail("Blocker not found, or it is already resolved.");

  revalidateBlockerViews(data.client_id);
  return ok(undefined, `Resolved "${data.title}".`);
}

export async function deleteBlockerAction(blockerId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(blockerId).success) return fail("Invalid blocker.");

  const { data, error } = await ctx.supabase.from("blockers").delete().eq("id", blockerId).select("client_id").maybeSingle();
  if (error) return fromDbError(error, "Could not delete the blocker.");
  if (!data) return fail("Blocker not found.");

  revalidateBlockerViews(data.client_id);
  return ok(undefined, "Blocker deleted.");
}
