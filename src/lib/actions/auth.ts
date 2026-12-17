"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validations/auth";
import { fail, fromZodError, type ActionResult } from "@/lib/action-result";

function safeNext(next: unknown): string {
  // Only allow same-site relative paths to prevent open redirects.
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/overview";
}

export async function signIn(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "invalid_credentials" || error.status === 400) return fail("Incorrect email or password.");
    if (error.status === 429) return fail("Too many attempts. Please wait a minute and try again.");
    console.error("[auth] sign-in failed:", error.message);
    return fail("Could not sign in right now. Please try again.");
  }
  redirect(safeNext(next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
