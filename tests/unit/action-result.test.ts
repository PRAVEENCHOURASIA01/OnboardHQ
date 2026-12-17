import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { fromDbError, fromZodError } from "@/lib/action-result";
import { sanitizeSearch } from "@/lib/services/shared";

describe("database error mapping", () => {
  it("passes workflow rule messages from triggers straight through", () => {
    const r = fromDbError({ code: "23514", message: "Invalid status transition: New -> Completed" });
    expect(r).toEqual({ ok: false, error: "Invalid status transition: New -> Completed", fieldErrors: undefined });
  });

  it("hides raw constraint messages", () => {
    const r = fromDbError({ code: "23514", message: 'new row for relation "clients" violates check constraint' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe("The data did not pass validation.");
  });

  it("maps RLS and FK errors to helpful messages", () => {
    const rls = fromDbError({ code: "42501", message: "permission denied" });
    const fk = fromDbError({ code: "23503", message: "fk" });
    expect(!rls.ok && rls.error).toMatch(/permission/);
    expect(!fk.ok && fk.error).toMatch(/no longer exists/);
  });

  it("logs and genericises unknown errors", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = fromDbError({ code: "XX000", message: "internal detail" }, "Could not save.");
    expect(!r.ok && r.error).toBe("Could not save.");
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("zod error mapping", () => {
  it("returns the first message per field", () => {
    const schema = z.object({ a: z.string().min(2, "too short"), b: z.number() });
    const parsed = schema.safeParse({ a: "x", b: "nope" });
    const r = fromZodError(parsed.error!);
    expect(!r.ok && r.fieldErrors).toEqual({ a: "too short", b: expect.any(String) });
  });
});

describe("search sanitising", () => {
  it("strips PostgREST filter syntax and wildcards", () => {
    expect(sanitizeSearch("acme),status.eq.completed")).toBe("acme status.eq.completed");
    expect(sanitizeSearch("50% off_*")).toBe("50 off");
    expect(sanitizeSearch("  Northwind   Apparel ")).toBe("Northwind Apparel");
  });
});
