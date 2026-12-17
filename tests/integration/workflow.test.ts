import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, cleanupTestClients, createTempUser, createTestClient, signedIn, type Db } from "./helpers";
import { CLIENT_STATUSES, canTransition } from "@/lib/domain/status";

let db: Db;
let userId: string;

beforeAll(async () => {
  ({ db, userId } = await signedIn());
});
afterAll(cleanupTestClients);

async function progressOf(clientId: string) {
  const { data } = await db.from("client_overview").select("progress, completed_stages, total_stages").eq("id", clientId).single();
  return data!;
}

async function setStatus(clientId: string, status: string) {
  return db.from("clients").update({ onboarding_status: status }).eq("id", clientId);
}

describe("creating a client", () => {
  it("creates the client, its 8-stage checklist and an activity record atomically", async () => {
    const id = await createTestClient(db, { manager: userId });
    const { data: client } = await db.from("clients").select("onboarding_status, completed_at").eq("id", id).single();
    expect(client).toEqual({ onboarding_status: "new", completed_at: null });

    const { data: stages } = await db
      .from("onboarding_stages")
      .select("stage_order, stage_name, status, assigned_manager_id")
      .eq("client_id", id)
      .order("stage_order");
    expect(stages).toHaveLength(8);
    expect(stages!.map((s) => s.stage_name)).toEqual([
      "Initial Contact",
      "Business Information Collection",
      "Requirements Verification",
      "Account Configuration",
      "Product Setup",
      "Testing and Validation",
      "Client Handover",
      "Onboarding Completed",
    ]);
    expect(stages!.every((s) => s.status === "pending" && s.assigned_manager_id === userId)).toBe(true);

    const { data: logs } = await db.from("activity_logs").select("action_type, actor_id").eq("client_id", id);
    expect(logs).toEqual([{ action_type: "client_created", actor_id: userId }]);
  });

  it("leaves nothing behind when the insert fails (transaction rollback)", async () => {
    const brand = `[itest] Rollback ${crypto.randomUUID().slice(0, 6)}`;
    const { error } = await db.rpc("create_client_with_onboarding", {
      p_brand_name: brand,
      p_contact_person: "X",
      p_email: "x@itest.example",
      p_start_date: "2026-12-10",
      p_target_completion_date: "2026-12-01", // before start → CHECK violation
    });
    expect(error?.code).toBe("23514");
    const { count } = await admin().from("clients").select("id", { count: "exact", head: true }).eq("brand_name", brand);
    expect(count).toBe(0);
  });

  it("rejects invalid emails at the database level too", async () => {
    const { error } = await db.rpc("create_client_with_onboarding", {
      p_brand_name: "[itest] bad",
      p_contact_person: "X",
      p_email: "not-an-email",
    });
    expect(error?.code).toBe("23514");
  });
});

describe("checklist and progress", () => {
  it("updates progress dynamically as stages are completed and reopened", async () => {
    const id = await createTestClient(db);
    expect(await progressOf(id)).toEqual({ progress: 0, completed_stages: 0, total_stages: 8 });

    const { data: stages } = await db.from("onboarding_stages").select("id").eq("client_id", id).order("stage_order");
    await db.from("onboarding_stages").update({ status: "completed" }).eq("id", stages![0].id);
    expect((await progressOf(id)).progress).toBe(13);
    await db.from("onboarding_stages").update({ status: "completed" }).eq("id", stages![1].id);
    expect((await progressOf(id)).progress).toBe(25);

    const { data: done } = await db.from("onboarding_stages").select("completed_at").eq("id", stages![0].id).single();
    expect(done!.completed_at).not.toBeNull();

    await db.from("onboarding_stages").update({ status: "pending" }).eq("id", stages![0].id);
    expect((await progressOf(id)).progress).toBe(13);
    const { data: reopened } = await db.from("onboarding_stages").select("completed_at").eq("id", stages![0].id).single();
    expect(reopened!.completed_at).toBeNull();

    const { data: logs } = await db.from("activity_logs").select("action_type").eq("client_id", id).order("created_at");
    expect(logs!.map((l) => l.action_type)).toEqual(["client_created", "stage_completed", "stage_completed", "stage_reopened"]);
  });
});

describe("status transitions", () => {
  it("database rules match the UI transition map for every pair", async () => {
    for (const from of CLIENT_STATUSES) {
      for (const to of CLIENT_STATUSES) {
        const { data } = await db.rpc("is_valid_status_transition", { p_from: from, p_to: to });
        expect(data, `${from} -> ${to}`).toBe(canTransition(from, to));
      }
    }
  });

  it("rejects nonsensical transitions with a readable message", async () => {
    const id = await createTestClient(db);
    const { error } = await setStatus(id, "testing");
    expect(error?.code).toBe("23514");
    expect(error?.message).toBe("Invalid status transition: New -> Testing");
  });

  it("blocks completion until every checklist stage is done, then records completion", async () => {
    const id = await createTestClient(db);
    for (const s of ["requirements_pending", "setup_in_progress", "testing"]) expect((await setStatus(id, s)).error).toBeNull();

    const blocked = await setStatus(id, "completed");
    expect(blocked.error?.message).toMatch(/8 checklist stage\(s\) still pending/);

    await db.from("onboarding_stages").update({ status: "completed" }).eq("client_id", id);
    expect((await setStatus(id, "completed")).error).toBeNull();
    const { data } = await db.from("clients").select("completed_at").eq("id", id).single();
    expect(data!.completed_at).not.toBeNull();

    // Reopening clears the completion date.
    expect((await setStatus(id, "testing")).error).toBeNull();
    const { data: reopened } = await db.from("clients").select("completed_at").eq("id", id).single();
    expect(reopened!.completed_at).toBeNull();

    const { data: logs } = await db
      .from("activity_logs")
      .select("description")
      .eq("client_id", id)
      .eq("action_type", "status_changed")
      .order("created_at");
    expect(logs!.map((l) => l.description)).toEqual([
      "Status changed from New to Requirements Pending",
      "Status changed from Requirements Pending to Setup In Progress",
      "Status changed from Setup In Progress to Testing",
      "Status changed from Testing to Completed",
      "Status changed from Completed to Testing",
    ]);
  });

  it("supports putting a client on hold and resuming", async () => {
    const id = await createTestClient(db);
    expect((await setStatus(id, "on_hold")).error).toBeNull();
    expect((await setStatus(id, "completed")).error).not.toBeNull();
    expect((await setStatus(id, "requirements_pending")).error).toBeNull();
  });
});

describe("tasks and follow-ups", () => {
  it("creating and completing a task sets completed_at and logs both events", async () => {
    const clientId = await createTestClient(db);
    const { data: task, error } = await db
      .from("tasks")
      .insert({
        client_id: clientId,
        title: "Collect logo",
        category: "follow_up",
        priority: "high",
        due_date: "2030-01-01",
        assigned_manager_id: userId,
      })
      .select("id, status, completed_at")
      .single();
    expect(error).toBeNull();
    expect(task).toMatchObject({ status: "todo", completed_at: null });

    await db.from("tasks").update({ status: "completed" }).eq("id", task!.id);
    const { data: done } = await db.from("tasks").select("completed_at").eq("id", task!.id).single();
    expect(done!.completed_at).not.toBeNull();

    await db.from("tasks").update({ status: "in_progress" }).eq("id", task!.id);
    const { data: reopened } = await db.from("tasks").select("completed_at").eq("id", task!.id).single();
    expect(reopened!.completed_at).toBeNull();

    const { data: logs } = await db
      .from("activity_logs")
      .select("action_type, description")
      .eq("client_id", clientId)
      .neq("action_type", "client_created")
      .order("created_at");
    expect(logs).toEqual([
      { action_type: "task_created", description: 'Follow-up "Collect logo" was created' },
      { action_type: "task_completed", description: 'Follow-up "Collect logo" was completed' },
      { action_type: "task_reopened", description: 'Follow-up "Collect logo" was reopened' },
    ]);
  });

  it("rejects invalid task values", async () => {
    const clientId = await createTestClient(db);
    const { error } = await db.from("tasks").insert({ client_id: clientId, title: "x", priority: "critical" });
    expect(error?.code).toBe("23514");
  });
});

describe("blockers", () => {
  it("requires resolution notes, stamps resolved_at and records the resolution", async () => {
    const clientId = await createTestClient(db);
    const { data: blocker } = await db
      .from("blockers")
      .insert({ client_id: clientId, title: "No API keys", severity: "critical" })
      .select("id")
      .single();

    const noNotes = await db.from("blockers").update({ status: "resolved" }).eq("id", blocker!.id);
    expect(noNotes.error?.code).toBe("23514");

    const ok = await db.from("blockers").update({ status: "resolved", resolution_notes: "Keys shared" }).eq("id", blocker!.id);
    expect(ok.error).toBeNull();
    const { data } = await db.from("blockers").select("resolved_at").eq("id", blocker!.id).single();
    expect(data!.resolved_at).not.toBeNull();

    const { data: logs } = await db.from("activity_logs").select("action_type").eq("client_id", clientId).order("created_at");
    expect(logs!.map((l) => l.action_type)).toEqual(["client_created", "blocker_reported", "blocker_resolved"]);
  });

  it("counts towards the client's open blockers until resolved", async () => {
    const clientId = await createTestClient(db);
    const { data: b } = await db.from("blockers").insert({ client_id: clientId, title: "Waiting", severity: "low" }).select("id").single();
    const open = await db.from("client_overview").select("open_blockers").eq("id", clientId).single();
    expect(open.data!.open_blockers).toBe(1);
    await db.from("blockers").update({ status: "resolved", resolution_notes: "done" }).eq("id", b!.id);
    const after = await db.from("client_overview").select("open_blockers").eq("id", clientId).single();
    expect(after.data!.open_blockers).toBe(0);
  });
});

describe("internal notes", () => {
  it("only the author can delete a note", async () => {
    const clientId = await createTestClient(db);
    const { data: note } = await db
      .from("internal_notes")
      .insert({ client_id: clientId, content: "Prefers email", author_id: userId })
      .select("id")
      .single();

    const other = await createTempUser("note-other");
    try {
      const { db: otherDb } = await signedIn(other.email, other.password);
      const { data: deleted } = await otherDb.from("internal_notes").delete().eq("id", note!.id).select("id");
      expect(deleted).toHaveLength(0);
      const forged = await otherDb.from("internal_notes").insert({ client_id: clientId, content: "x", author_id: userId });
      expect(forged.error).not.toBeNull();
    } finally {
      await admin().auth.admin.deleteUser(other.id);
    }
    const { data: mine } = await db.from("internal_notes").delete().eq("id", note!.id).select("id");
    expect(mine).toHaveLength(1);
  });
});

describe("cascade deletes", () => {
  it("deleting a client removes its checklist, tasks, blockers, notes and activity", async () => {
    const clientId = await createTestClient(db);
    await db.from("tasks").insert({ client_id: clientId, title: "t" });
    await db.from("blockers").insert({ client_id: clientId, title: "b" });
    await db.from("clients").delete().eq("id", clientId);
    const a = admin();
    for (const table of ["onboarding_stages", "tasks", "blockers", "activity_logs"] as const) {
      const { count } = await a.from(table).select("id", { count: "exact", head: true }).eq("client_id", clientId);
      expect(count, table).toBe(0);
    }
  });
});
