"use server";

import { revalidatePath } from "next/cache";
import { clientFormSchema, clientStatusChangeSchema, stageUpdateSchema } from "@/lib/validations/client";
import { emptyToNull, uuid } from "@/lib/validations/common";
import { fail, fromDbError, fromZodError, ok, type ActionResult } from "@/lib/action-result";
import { STATUS_LABELS } from "@/lib/domain/status";
import { getActionContext, UNAUTHENTICATED } from "./context";

function revalidateClientViews(clientId?: string) {
  revalidatePath("/overview", "layout");
  revalidatePath("/clients");
  if (clientId) revalidatePath(`/clients/${clientId}`);
}

/**
 * Create a client, its default 8-stage checklist and the initial activity
 * record in one database transaction (see create_client_with_onboarding).
 */
export async function createClientAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = clientFormSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const v = parsed.data;

  const { data, error } = await ctx.supabase.rpc("create_client_with_onboarding", {
    p_brand_name: v.brand_name,
    p_contact_person: v.contact_person,
    p_email: v.email,
    p_phone: emptyToNull(v.phone) ?? undefined,
    p_website: emptyToNull(v.website) ?? undefined,
    p_business_type: emptyToNull(v.business_type) ?? undefined,
    p_assigned_manager_id: emptyToNull(v.assigned_manager_id) ?? undefined,
    p_start_date: v.start_date,
    p_target_completion_date: emptyToNull(v.target_completion_date) ?? undefined,
    p_notes: emptyToNull(v.notes) ?? undefined,
  });
  if (error) return fromDbError(error, "Could not create the client.");

  revalidateClientViews();
  return ok({ id: data as string }, `${v.brand_name} added with its onboarding checklist.`);
}

export async function updateClientAction(clientId: string, input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(clientId).success) return fail("Invalid client.");
  const parsed = clientFormSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const v = parsed.data;

  const { error, count } = await ctx.supabase
    .from("clients")
    .update(
      {
        brand_name: v.brand_name,
        contact_person: v.contact_person,
        email: v.email,
        phone: emptyToNull(v.phone),
        website: emptyToNull(v.website),
        business_type: emptyToNull(v.business_type),
        assigned_manager_id: emptyToNull(v.assigned_manager_id),
        start_date: v.start_date,
        target_completion_date: emptyToNull(v.target_completion_date),
        notes: emptyToNull(v.notes),
      },
      { count: "exact" },
    )
    .eq("id", clientId);
  if (error) return fromDbError(error, "Could not update the client.");
  if (count === 0) return fail("Client not found. It may have been deleted.");

  revalidateClientViews(clientId);
  return ok(undefined, "Client details saved.");
}

export async function deleteClientAction(clientId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(clientId).success) return fail("Invalid client.");

  const { error, count } = await ctx.supabase.from("clients").delete({ count: "exact" }).eq("id", clientId);
  if (error) return fromDbError(error, "Could not delete the client.");
  if (count === 0) return fail("Client not found. It may have been deleted.");

  revalidateClientViews();
  revalidatePath("/tasks", "layout");
  return ok(undefined, "Client deleted.");
}

/** Status changes are validated by a database trigger (allowed transitions, checklist complete). */
export async function changeClientStatusAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = clientStatusChangeSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { error, count } = await ctx.supabase
    .from("clients")
    .update({ onboarding_status: parsed.data.status }, { count: "exact" })
    .eq("id", parsed.data.client_id);
  if (error) return fromDbError(error, "Could not change the status.");
  if (count === 0) return fail("Client not found. It may have been deleted.");

  revalidateClientViews(parsed.data.client_id);
  return ok(undefined, `Status changed to ${STATUS_LABELS[parsed.data.status]}.`);
}

export async function setStageCompletedAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = stageUpdateSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { data, error } = await ctx.supabase
    .from("onboarding_stages")
    .update({ status: parsed.data.completed ? "completed" : "pending" })
    .eq("id", parsed.data.stage_id)
    .select("client_id, stage_name")
    .maybeSingle();
  if (error) return fromDbError(error, "Could not update the stage.");
  if (!data) return fail("Stage not found.");

  revalidateClientViews(data.client_id);
  return ok(undefined, parsed.data.completed ? `"${data.stage_name}" completed.` : `"${data.stage_name}" reopened.`);
}
