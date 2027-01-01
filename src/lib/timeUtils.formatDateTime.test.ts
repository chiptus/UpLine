import { describe, expect, it } from "vitest";
import { formatDateTime, formatTimeOnly } from "./timeUtils";

const TZ = "Europe/Lisbon";

describe("formatDateTime", () => {
  it("returns null for null input", () => {
    expect(formatDateTime(null, { timezone: TZ })).toBeNull();
  });

  it("formats date and time in 12-hour format", () => {
    const result = formatDateTime("2024-12-15T14:30:00Z", { timezone: TZ });
    expect(result).toContain("Dec 15");
  });

  it("formats date and time in 24-hour format", () => {
    const result = formatDateTime("2024-12-15T14:30:00Z", {
      use24Hour: true,
      timezone: TZ,
    });
    expect(result).toContain("Dec 15");
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it("returns null for invalid date", () => {
    expect(formatDateTime("invalid-date", { timezone: TZ })).toBeNull();
  });

  it("handles different months", () => {
    const jan = formatDateTime("2024-01-15T14:00:00Z", { timezone: TZ });
    const jun = formatDateTime("2024-06-15T14:00:00Z", { timezone: TZ });
    expect(jan).toContain("Jan");
    expect(jun).toContain("Jun");
  });
});

describe("formatTimeOnly", () => {
  it("returns null for null start time", () => {
    expect(formatTimeOnly(null, null, { timezone: TZ })).toBeNull();
  });

  it("formats single time in 12-hour format", () => {
    const result = formatTimeOnly("2024-12-15T14:30:00Z", null, {
      timezone: TZ,
    });
    expect(result).toBeTruthy();
  });

  it("formats single time in 24-hour format", () => {
    const result = formatTimeOnly("2024-12-15T14:30:00Z", null, {
      use24Hour: true,
      timezone: TZ,
    });
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it("formats time range in 12-hour format", () => {
    const result = formatTimeOnly(
      "2024-12-15T14:00:00Z",
      "2024-12-15T16:00:00Z",
      { timezone: TZ },
    );
    expect(result).toContain("-");
  });

  it("formats time range in 24-hour format", () => {
    const result = formatTimeOnly(
      "2024-12-15T14:00:00Z",
      "2024-12-15T16:00:00Z",
      { use24Hour: true, timezone: TZ },
    );
    expect(result).toContain("-");
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it("returns null for invalid start time", () => {
    expect(formatTimeOnly("invalid", null, { timezone: TZ })).toBeNull();
  });

  it("handles invalid end time gracefully", () => {
    const result = formatTimeOnly("2024-12-15T14:00:00Z", "invalid", {
      timezone: TZ,
    });
    expect(result).toBeTruthy();
    expect(result).not.toContain("-");
  });

  it("formats in the given timezone instead of the browser zone", () => {
    // 14:00 UTC is 14:00 in Lisbon (WET, UTC+0 in December) and 09:00 in New York (UTC-5).
    const lisbon = formatTimeOnly("2024-12-15T14:00:00Z", null, {
      use24Hour: true,
      timezone: "Europe/Lisbon",
    });
    const newYork = formatTimeOnly("2024-12-15T14:00:00Z", null, {
      use24Hour: true,
      timezone: "America/New_York",
    });
    expect(lisbon).toBe("14:00");
    expect(newYork).toBe("09:00");
  });
});
