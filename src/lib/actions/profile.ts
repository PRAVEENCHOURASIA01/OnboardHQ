"use server";

import { revalidatePath } from "next/cache";
import { profileSchema } from "@/lib/validations/auth";
import { fail, fromDbError, fromZodError, ok, type ActionResult } from "@/lib/action-result";
import { getActionContext, UNAUTHENTICATED } from "./context";

/** Users can only update their own profile (also enforced by RLS). */
export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { error } = await ctx.supabase.from("profiles").update({ full_name: parsed.data.full_name }).eq("id", ctx.userId);
  if (error) return fromDbError(error, "Could not save your profile.");

  revalidatePath("/", "layout");
  return ok(undefined, "Profile updated.");
}
