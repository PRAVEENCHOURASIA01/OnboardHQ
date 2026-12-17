import { describe, expect, it } from "vitest";
import { daysUntilDue, isOverdue } from "@/lib/domain/tasks";
import { addDaysISO, todayISO } from "@/lib/dates";

const TODAY = "2026-12-17";

describe("overdue task identification", () => {
  it("flags open tasks due before today", () => {
    expect(isOverdue({ status: "todo", due_date: "2026-12-16" }, TODAY)).toBe(true);
    expect(isOverdue({ status: "in_progress", due_date: "2026-11-01" }, TODAY)).toBe(true);
  });

  it("does not flag tasks due today or later", () => {
    expect(isOverdue({ status: "todo", due_date: TODAY }, TODAY)).toBe(false);
    expect(isOverdue({ status: "todo", due_date: "2026-12-18" }, TODAY)).toBe(false);
  });

  it("never flags completed tasks or tasks without a due date", () => {
    expect(isOverdue({ status: "completed", due_date: "2026-01-01" }, TODAY)).toBe(false);
    expect(isOverdue({ status: "todo", due_date: null }, TODAY)).toBe(false);
  });

  it("counts days until due (negative when late)", () => {
    expect(daysUntilDue("2026-12-20", TODAY)).toBe(3);
    expect(daysUntilDue(TODAY, TODAY)).toBe(0);
    expect(daysUntilDue("2026-12-14", TODAY)).toBe(-3);
    expect(daysUntilDue("2027-01-01", TODAY)).toBe(15);
  });
});

describe("UTC business day", () => {
  it("uses the UTC calendar date so server, browser and Postgres agree", () => {
    // 23:30 on 16 Dec in UTC-5 is already 17 Dec in UTC.
    expect(todayISO(new Date("2026-12-17T04:30:00Z"))).toBe("2026-12-17");
    expect(addDaysISO(7, new Date("2026-12-28T12:00:00Z"))).toBe("2027-01-04");
  });
});
