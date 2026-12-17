import { config } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";

// Destructive tests must never touch a hosted project.
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
  throw new Error(`Integration tests only run against local Supabase (got ${url || "no URL"}). Run \`npm run db:start\`.`);
}

export type Db = SupabaseClient<Database>;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

export const anon = (): Db => createClient<Database>(url, publishableKey, opts);
export const admin = (): Db => createClient<Database>(url, secretKey, opts);

/** A client signed in as a team member — every query runs under RLS as that user. */
export async function signedIn(
  email = process.env.DEMO_USER_EMAIL!,
  password = process.env.DEMO_USER_PASSWORD!,
): Promise<{ db: Db; userId: string }> {
  const db = anon();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}. Did you run npm run db:seed?`);
  return { db, userId: data.user.id };
}

/** Create a throwaway team member with a known password (cleaned up by the caller). */
export async function createTempUser(name: string) {
  const email = `${name}-${Date.now()}@test.onboardhq.test`;
  const password = `Pw-${crypto.randomUUID()}`;
  const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  return { id: data.user.id, email, password };
}

export const PREFIX = "[itest]";

export async function createTestClient(db: Db, overrides: Partial<{ brand: string; start: string; manager: string }> = {}) {
  const { data, error } = await db.rpc("create_client_with_onboarding", {
    p_brand_name: `${PREFIX} ${overrides.brand ?? "Brand"} ${crypto.randomUUID().slice(0, 6)}`,
    p_contact_person: "Test Contact",
    p_email: "contact@itest.example",
    p_start_date: overrides.start,
    p_assigned_manager_id: overrides.manager,
  });
  if (error) throw error;
  return data as string;
}

export async function cleanupTestClients() {
  await admin().from("clients").delete().like("brand_name", `${PREFIX}%`);
}
