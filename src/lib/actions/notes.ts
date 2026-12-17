"use server";

import { revalidatePath } from "next/cache";
import { noteSchema } from "@/lib/validations/note";
import { uuid } from "@/lib/validations/common";
import { fail, fromDbError, fromZodError, ok, type ActionResult } from "@/lib/action-result";
import { getActionContext, UNAUTHENTICATED } from "./context";

export async function addNoteAction(input: unknown): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { error } = await ctx.supabase
    .from("internal_notes")
    .insert({ client_id: parsed.data.client_id, content: parsed.data.content, author_id: ctx.userId });
  if (error) return fromDbError(error, "Could not save the note.");

  revalidatePath(`/clients/${parsed.data.client_id}`);
  revalidatePath("/overview");
  return ok(undefined, "Note added.");
}

/** RLS only lets authors delete their own notes. */
export async function deleteNoteAction(noteId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return fail(UNAUTHENTICATED);
  if (!uuid.safeParse(noteId).success) return fail("Invalid note.");

  const { data, error } = await ctx.supabase.from("internal_notes").delete().eq("id", noteId).select("client_id").maybeSingle();
  if (error) return fromDbError(error, "Could not delete the note.");
  if (!data) return fail("You can only delete notes you wrote.");

  revalidatePath(`/clients/${data.client_id}`);
  return ok(undefined, "Note deleted.");
}
