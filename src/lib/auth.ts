import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

/**
 * Data Access Layer entry point: verifies the session on the server and
 * returns the signed-in team member, or redirects to /login. Memoised per
 * request so layouts and pages can both call it cheaply.
 */
export const requireUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("id, email, full_name, avatar_url").eq("id", userId).maybeSingle();

  const email = profile?.email ?? (data.claims.email as string | undefined) ?? "";
  return {
    id: userId,
    email,
    fullName: profile?.full_name ?? email.split("@")[0],
    avatarUrl: profile?.avatar_url ?? null,
  };
});
