import { describe, expect, it } from "vitest";
import { calculateProgress, progressFromStages } from "@/lib/domain/progress";

describe("progress calculation", () => {
  it("is completed / total × 100, rounded", () => {
    expect(calculateProgress(0, 8)).toBe(0);
    expect(calculateProgress(1, 8)).toBe(13); // 12.5 → 13
    expect(calculateProgress(2, 8)).toBe(25);
    expect(calculateProgress(3, 8)).toBe(38); // 37.5 → 38
    expect(calculateProgress(8, 8)).toBe(100);
    expect(calculateProgress(1, 3)).toBe(33);
  });

  it("handles zero checklist items safely", () => {
    expect(calculateProgress(0, 0)).toBe(0);
    expect(calculateProgress(5, 0)).toBe(0);
    expect(calculateProgress(0, -1)).toBe(0);
  });

  it("clamps impossible inputs", () => {
    expect(calculateProgress(10, 8)).toBe(100);
    expect(calculateProgress(-2, 8)).toBe(0);
  });

  it("derives progress from stage rows", () => {
    const stages = [{ status: "completed" }, { status: "pending" }, { status: "completed" }, { status: "pending" }];
    expect(progressFromStages(stages)).toBe(50);
    expect(progressFromStages([])).toBe(0);
  });
});
