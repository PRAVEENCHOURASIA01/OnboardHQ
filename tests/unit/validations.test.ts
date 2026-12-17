import { describe, expect, it } from "vitest";
import { clientFormSchema, clientListQuerySchema } from "@/lib/validations/client";
import { taskFormSchema } from "@/lib/validations/task";
import { resolveBlockerSchema, blockerFormSchema } from "@/lib/validations/blocker";
import { loginSchema } from "@/lib/validations/auth";

const validClient = {
  brand_name: "Aurora Candle Co.",
  contact_person: "Meera Joshi",
  email: "Meera@AuroraCandle.example",
  phone: "+91 98765 43210",
  website: "auroracandle.example",
  business_type: "",
  assigned_manager_id: "",
  start_date: "2026-12-17",
  target_completion_date: "2027-02-01",
  notes: "",
};

const errorsOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));

describe("client form validation", () => {
  it("accepts a valid client and normalises email and website", () => {
    const r = clientFormSchema.safeParse(validClient);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("meera@auroracandle.example");
    expect(r.data?.website).toBe("https://auroracandle.example");
  });

  it("requires brand name and contact person", () => {
    const r = clientFormSchema.safeParse({ ...validClient, brand_name: "  ", contact_person: "" });
    expect(errorsOf(r)).toMatchObject({ brand_name: "Brand name is required", contact_person: "Contact person is required" });
  });

  it("rejects invalid email and phone", () => {
    const r = clientFormSchema.safeParse({ ...validClient, email: "not-an-email", phone: "call me" });
    expect(Object.keys(errorsOf(r))).toEqual(expect.arrayContaining(["email", "phone"]));
  });

  it("accepts an empty optional phone and common phone formats", () => {
    for (const phone of ["", "+44 20 7946 0101", "(415) 555-0142", "9820011201"]) {
      expect(clientFormSchema.safeParse({ ...validClient, phone }).success).toBe(true);
    }
    expect(clientFormSchema.safeParse({ ...validClient, phone: "12345" }).success).toBe(false);
  });

  it("rejects a target date before the start date", () => {
    const r = clientFormSchema.safeParse({ ...validClient, target_completion_date: "2026-12-01" });
    expect(errorsOf(r)).toMatchObject({ target_completion_date: "Target date cannot be before the start date" });
  });

  it("rejects impossible calendar dates", () => {
    expect(clientFormSchema.safeParse({ ...validClient, start_date: "2026-02-30" }).success).toBe(false);
  });
});

describe("client list query", () => {
  it("falls back to safe defaults for junk input", () => {
    const q = clientListQuerySchema.parse({ q: "  shoes ", status: "bogus", manager: "x", sort: "drop table", dir: "up", page: "-4" });
    expect(q).toEqual({ q: "shoes", status: "", manager: "", sort: "updated_at", dir: "desc", page: 1 });
  });
});

describe("task form validation", () => {
  const base = {
    title: "Chase catalogue",
    description: "",
    client_id: "7c3c1c8e-6b8a-4f8e-9a51-2f1f4a3b9d10",
    category: "task" as const,
    priority: "high" as const,
    status: "todo" as const,
    assigned_manager_id: "",
    due_date: "",
  };

  it("allows a plain task without due date or assignee", () => {
    expect(taskFormSchema.safeParse(base).success).toBe(true);
  });

  it("requires a client", () => {
    expect(errorsOf(taskFormSchema.safeParse({ ...base, client_id: "" }))).toMatchObject({ client_id: "Select a client" });
  });

  it("requires due date and assignee for follow-ups", () => {
    const r = taskFormSchema.safeParse({ ...base, category: "follow_up" });
    expect(errorsOf(r)).toMatchObject({
      due_date: "Follow-ups need a due date",
      assigned_manager_id: "Follow-ups need an assigned manager",
    });
  });

  it("rejects unknown priorities", () => {
    expect(taskFormSchema.safeParse({ ...base, priority: "critical" }).success).toBe(false);
  });
});

describe("blocker validation", () => {
  it("requires resolution notes to resolve", () => {
    expect(resolveBlockerSchema.safeParse({ blocker_id: "7c3c1c8e-6b8a-4f8e-9a51-2f1f4a3b9d10", resolution_notes: "   " }).success).toBe(
      false,
    );
    expect(resolveBlockerSchema.safeParse({ blocker_id: "7c3c1c8e-6b8a-4f8e-9a51-2f1f4a3b9d10", resolution_notes: "Fixed" }).success).toBe(
      true,
    );
  });

  it("does not allow creating a blocker directly as resolved", () => {
    const r = blockerFormSchema.safeParse({
      title: "x",
      description: "",
      client_id: "7c3c1c8e-6b8a-4f8e-9a51-2f1f4a3b9d10",
      severity: "high",
      status: "resolved",
      assigned_manager_id: "",
    });
    expect(r.success).toBe(false);
  });
});

describe("login validation", () => {
  it("requires a valid email and a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "nope", password: "" }).success).toBe(false);
  });
});
