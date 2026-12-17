import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Every Server Action is a public HTTP endpoint, so each one re-verifies the
 * session here rather than trusting the page that rendered the form.
 */
export async function getActionContext() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  return { supabase, userId };
}

export const UNAUTHENTICATED = "Your session has expired. Please sign in again.";
