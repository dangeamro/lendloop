import { describe, expect, it } from "vitest";
import {
  hasDateConflict,
  isIsoDate,
  normalizeToolInput,
  requiredText,
  validateLoanDateRange,
} from "../convex/lib/validation";

describe("date validation", () => {
  it("accepts the same start and end date", () => {
    expect(validateLoanDateRange("2026-01-01", "2026-01-01")).toEqual({
      ok: true,
      value: { startDate: "2026-01-01", endDate: "2026-01-01" },
    });
  });

  it("accepts a range that ends after it starts", () => {
    expect(validateLoanDateRange("2026-01-01", "2026-01-31").ok).toBe(true);
  });

  it("rejects an end date before the start date", () => {
    expect(validateLoanDateRange("2026-01-31", "2026-01-01")).toEqual({
      ok: false,
      error: "End date must be on or after start date.",
    });
  });

  it.each([
    "",
    "2026-13-01",
    "2026-02-30",
    "2026-02-29",
    "01/02/2026",
    "2026-1-01",
    "not-a-date",
  ])("rejects invalid date %s", (value) => {
    expect(isIsoDate(value)).toBe(false);
  });

  it("accepts real calendar dates", () => {
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2026-02-28")).toBe(true);
  });
});

describe("text normalization", () => {
  it("trims and returns valid text", () => {
    expect(requiredText("  Cordless drill  ", 120, "Tool name")).toEqual({
      ok: true,
      value: "Cordless drill",
    });
  });

  it("rejects blank text", () => {
    expect(requiredText("   ", 120, "Tool name")).toEqual({
      ok: false,
      error: "Tool name is required.",
    });
  });

  it("enforces the maximum length", () => {
    expect(requiredText("a".repeat(121), 120, "Tool name")).toEqual({
      ok: false,
      error: "Tool name must be 120 characters or fewer.",
    });
  });
});

describe("tool input normalization", () => {
  it("trims name and description and accepts a valid category", () => {
    expect(
      normalizeToolInput({
        name: "  Drill  ",
        category: "power_tools",
        description: "  Good condition  ",
      })
    ).toEqual({
      ok: true,
      value: {
        name: "Drill",
        category: "power_tools",
        description: "Good condition",
      },
    });
  });

  it("rejects unknown categories", () => {
    expect(
      normalizeToolInput({
        name: "Drill",
        category: "weapons",
        description: "Dangerous",
      })
    ).toEqual({ ok: false, error: "Choose a valid tool category." });
  });

  it("rejects empty names and descriptions", () => {
    expect(
      normalizeToolInput({ name: "   ", category: "garden", description: "Fine" })
        .ok
    ).toBe(false);
    expect(
      normalizeToolInput({ name: "Shovel", category: "garden", description: "  " })
        .ok
    ).toBe(false);
  });
});

describe("date conflict detection", () => {
  const existing = [
    { startDate: "2026-01-01", endDate: "2026-01-05", status: "pending" },
    { startDate: "2026-02-01", endDate: "2026-02-10", status: "approved" },
    { startDate: "2026-03-01", endDate: "2026-03-05", status: "declined" },
  ];

  it("detects overlapping pending and approved loans", () => {
    expect(hasDateConflict("2026-01-03", "2026-01-04", existing)).toBe(true);
    expect(hasDateConflict("2026-02-10", "2026-02-20", existing)).toBe(true);
  });

  it("allows adjacent dates and non-overlapping ranges", () => {
    expect(hasDateConflict("2026-01-06", "2026-01-10", existing)).toBe(false);
    expect(hasDateConflict("2026-03-01", "2026-03-05", existing)).toBe(false);
  });
});