import { describe, expect, it } from "vitest";
import { allowedTransitions, canTransition, CLIENT_STATUSES, isClientStatus, transitionKind } from "@/lib/domain/status";

describe("status workflow", () => {
  it("allows the forward happy path one step at a time", () => {
    expect(canTransition("new", "requirements_pending")).toBe(true);
    expect(canTransition("requirements_pending", "setup_in_progress")).toBe(true);
    expect(canTransition("setup_in_progress", "testing")).toBe(true);
    expect(canTransition("testing", "completed")).toBe(true);
  });

  it("rejects nonsensical jumps", () => {
    expect(canTransition("new", "completed")).toBe(false);
    expect(canTransition("new", "testing")).toBe(false);
    expect(canTransition("requirements_pending", "completed")).toBe(false);
    expect(canTransition("on_hold", "completed")).toBe(false);
    expect(canTransition("completed", "new")).toBe(false);
    expect(canTransition("completed", "on_hold")).toBe(false);
  });

  it("allows correcting to the previous stage and reopening a completed onboarding", () => {
    expect(canTransition("testing", "setup_in_progress")).toBe(true);
    expect(canTransition("completed", "testing")).toBe(true);
  });

  it("lets every active stage go on hold and resume", () => {
    for (const s of ["new", "requirements_pending", "setup_in_progress", "testing"] as const) {
      expect(canTransition(s, "on_hold")).toBe(true);
      expect(canTransition("on_hold", s)).toBe(true);
    }
  });

  it("treats staying in the same status as a no-op", () => {
    for (const s of CLIENT_STATUSES) expect(canTransition(s, s)).toBe(true);
  });

  it("never lists the current status as an option", () => {
    for (const s of CLIENT_STATUSES) expect(allowedTransitions(s)).not.toContain(s);
  });

  it("classifies transitions for UI labels", () => {
    expect(transitionKind("new", "requirements_pending")).toBe("advance");
    expect(transitionKind("testing", "setup_in_progress")).toBe("correct");
    expect(transitionKind("testing", "on_hold")).toBe("hold");
    expect(transitionKind("on_hold", "testing")).toBe("resume");
    expect(transitionKind("completed", "testing")).toBe("reopen");
  });

  it("validates status strings", () => {
    expect(isClientStatus("testing")).toBe(true);
    expect(isClientStatus("done")).toBe(false);
    expect(isClientStatus(undefined)).toBe(false);
  });
});
