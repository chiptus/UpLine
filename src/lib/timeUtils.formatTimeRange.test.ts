import { describe, expect, it } from "vitest";
import { formatTimeRange } from "./timeUtils";

const TZ = "Europe/Lisbon";

describe("formatTimeRange", () => {
  it("returns null when both times are null", () => {
    expect(formatTimeRange(null, null, { timezone: TZ })).toBeNull();
  });

  it("formats start time only", () => {
    const result = formatTimeRange("2024-12-15T14:00:00Z", null, {
      timezone: TZ,
    });
    expect(result).toContain("Starts:");
    expect(result).toContain("Dec 15");
  });

  it("formats end time only", () => {
    const result = formatTimeRange(null, "2024-12-15T16:00:00Z", {
      timezone: TZ,
    });
    expect(result).toContain("Ends:");
    expect(result).toContain("Dec 15");
  });

  it("formats time range on same day in 12-hour format", () => {
    const result = formatTimeRange(
      "2024-12-15T14:00:00Z",
      "2024-12-15T16:00:00Z",
      { timezone: TZ },
    );
    expect(result).toBeTruthy();
    expect(result).toContain("-");
  });

  it("formats time range on same day in 24-hour format", () => {
    const result = formatTimeRange(
      "2024-12-15T14:00:00Z",
      "2024-12-15T16:00:00Z",
      { use24Hour: true, timezone: TZ },
    );
    expect(result).toBeTruthy();
    expect(result).toContain("-");
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it("formats time range across different days", () => {
    const result = formatTimeRange(
      "2024-12-15T10:00:00Z",
      "2024-12-16T14:00:00Z",
      { timezone: TZ },
    );
    expect(result).toContain("Dec 15");
    expect(result).toContain("Dec 16");
  });

  it("returns null for invalid start time", () => {
    const result = formatTimeRange("invalid", "2024-12-15T16:00:00Z", {
      timezone: TZ,
    });
    expect(result).toContain("Ends:");
  });

  it("returns null for invalid end time", () => {
    const result = formatTimeRange("2024-12-15T14:00:00Z", "invalid", {
      timezone: TZ,
    });
    expect(result).toContain("Starts:");
  });

  it("returns null for both invalid times", () => {
    expect(
      formatTimeRange("invalid", "also-invalid", { timezone: TZ }),
    ).toBeNull();
  });

  it("formats in the given timezone instead of the browser zone", () => {
    // 14:00 UTC is 14:00 in Lisbon (WET, UTC+0 in December) and 09:00 in New York (UTC-5).
    const lisbon = formatTimeRange(
      "2024-12-15T14:00:00Z",
      "2024-12-15T16:00:00Z",
      { use24Hour: true, timezone: "Europe/Lisbon" },
    );
    const newYork = formatTimeRange(
      "2024-12-15T14:00:00Z",
      "2024-12-15T16:00:00Z",
      { use24Hour: true, timezone: "America/New_York" },
    );
    expect(lisbon).toBe("Dec 15, 14:00 - 16:00");
    expect(newYork).toBe("Dec 15, 09:00 - 11:00");
  });

  it("includes the end date when the range crosses midnight in the given timezone but not in UTC", () => {
    // 06:00Z-08:00Z is one UTC day but Jul 10 23:00 - Jul 11 01:00 in Los Angeles (UTC-7).
    expect(
      formatTimeRange("2026-07-11T06:00:00Z", "2026-07-11T08:00:00Z", {
        use24Hour: true,
        timezone: "America/Los_Angeles",
      }),
    ).toBe("Jul 10, 23:00 - Jul 11, 01:00");
  });
});
