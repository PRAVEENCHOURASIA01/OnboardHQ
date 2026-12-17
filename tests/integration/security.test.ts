import { afterAll, describe, expect, it } from "vitest";
import { admin, anon, createTempUser, signedIn } from "./helpers";

describe("row level security", () => {
  const tempUsers: string[] = [];
  afterAll(async () => {
    for (const id of tempUsers) await admin().auth.admin.deleteUser(id);
  });

  it("anonymous visitors cannot read any onboarding data", async () => {
    const db = anon();
    for (const table of ["clients", "tasks", "blockers", "activity_logs", "internal_notes", "profiles", "onboarding_stages"] as const) {
      const { data, error } = await db.from(table).select("id").limit(1);
      // Either an explicit permission error or an empty result — never rows.
      expect(error !== null || (data ?? []).length === 0, table).toBe(true);
    }
    const { error } = await db.rpc("get_dashboard_metrics");
    expect(error).not.toBeNull();
  });

  it("anonymous visitors cannot create clients", async () => {
    const { error } = await anon().rpc("create_client_with_onboarding", { p_brand_name: "x", p_contact_person: "y", p_email: "a@b.co" });
    expect(error).not.toBeNull();
  });

  it("team members share access to all clients", async () => {
    const { db } = await signedIn();
    const { count, error } = await db.from("clients").select("id", { count: "exact", head: true });
    expect(error).toBeNull();
    expect(count).toBeGreaterThan(0);
  });

  it("users can update only their own profile", async () => {
    const other = await createTempUser("rls-other");
    tempUsers.push(other.id);
    const { db, userId } = await signedIn();

    const { data: own } = await db.from("profiles").update({ full_name: "Alex Morgan" }).eq("id", userId).select("id");
    expect(own).toHaveLength(1);

    const { data: theirs } = await db.from("profiles").update({ full_name: "Hacked" }).eq("id", other.id).select("id");
    expect(theirs).toHaveLength(0);
    const { data: check } = await admin().from("profiles").select("full_name").eq("id", other.id).single();
    expect(check?.full_name).toBe("rls-other");
  });

  it("profile email cannot be changed through the API", async () => {
    const { db, userId } = await signedIn();
    const { error } = await db.from("profiles").update({ email: "evil@example.com" }).eq("id", userId);
    expect(error).not.toBeNull();
  });

  it("the activity log is append-only for users", async () => {
    const { db } = await signedIn();
    const { data: row } = await db.from("activity_logs").select("id, client_id").limit(1).single();
    const insert = await db.from("activity_logs").insert({ client_id: row!.client_id, action_type: "note_added", description: "forged" });
    expect(insert.error).not.toBeNull();
    const del = await db.from("activity_logs").delete().eq("id", row!.id).select("id");
    expect(del.error !== null || (del.data ?? []).length === 0).toBe(true);
  });
});
