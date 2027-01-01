import { describe, expect, it } from "vitest";
import { toDatetimeLocal, toISOString, combineDateAndTime } from "./timeUtils";

describe("toDatetimeLocal", () => {
  it("returns empty string for null input", () => {
    expect(toDatetimeLocal(null)).toBe("");
  });

  it("returns empty string for empty string input", () => {
    expect(toDatetimeLocal("")).toBe("");
  });

  it("converts ISO string to datetime-local format", () => {
    const result = toDatetimeLocal("2024-12-15T14:30:00Z");
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("handles different times", () => {
    const morning = toDatetimeLocal("2024-12-15T08:00:00Z");
    const evening = toDatetimeLocal("2024-12-15T20:00:00Z");
    expect(morning).toBeTruthy();
    expect(evening).toBeTruthy();
  });
});

describe("toISOString", () => {
  it("returns empty string for empty input", () => {
    expect(toISOString("")).toBe("");
  });

  it("converts datetime-local format to ISO string", () => {
    const result = toISOString("2024-12-15T14:30");
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it("handles different datetime values", () => {
    const result1 = toISOString("2024-01-01T00:00");
    const result2 = toISOString("2024-12-31T23:59");
    expect(result1).toBeTruthy();
    expect(result2).toBeTruthy();
  });
});

describe("combineDateAndTime", () => {
  it("returns null when date is undefined", () => {
    expect(combineDateAndTime(undefined, "14:30")).toBeNull();
  });

  it("returns null when time is undefined", () => {
    expect(combineDateAndTime("2024-12-15", undefined)).toBeNull();
  });

  it("returns null when both are undefined", () => {
    expect(combineDateAndTime(undefined, undefined)).toBeNull();
  });

  it("combines date and time strings", () => {
    const result = combineDateAndTime("2024-12-15", "14:30");
    expect(result).toBe("2024-12-15 14:30:00");
  });

  it("pads single digit hours", () => {
    const result = combineDateAndTime("2024-12-15", "8:30");
    expect(result).toBe("2024-12-15 08:30:00");
  });

  it("handles time with seconds", () => {
    const result = combineDateAndTime("2024-12-15", "14:30:45");
    expect(result).toBe("2024-12-15 14:30:45");
  });

  it("pads time without seconds", () => {
    const result = combineDateAndTime("2024-12-15", "14:30");
    expect(result).toBe("2024-12-15 14:30:00");
  });

  it("trims whitespace from inputs", () => {
    const result = combineDateAndTime("  2024-12-15  ", "  14:30  ");
    expect(result).toBe("2024-12-15 14:30:00");
  });

  it("handles various time formats", () => {
    expect(combineDateAndTime("2024-12-15", "8:00")).toBe(
      "2024-12-15 08:00:00",
    );
    expect(combineDateAndTime("2024-12-15", "08:00")).toBe(
      "2024-12-15 08:00:00",
    );
    expect(combineDateAndTime("2024-12-15", "8:00:00")).toBe(
      "2024-12-15 08:00:00",
    );
    expect(combineDateAndTime("2024-12-15", "08:00:00")).toBe(
      "2024-12-15 08:00:00",
    );
  });
});
