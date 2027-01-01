import { describe, expect, it } from "vitest";
import {
  formatDayOnly,
  getFestivalDayLabel,
  getFestivalDayParts,
  areFestivalDaysAdjacent,
} from "./timeUtils";

describe("formatDayOnly", () => {
  it("returns null for null input", () => {
    expect(formatDayOnly(null, { timezone: "Europe/Lisbon" })).toBeNull();
  });

  it("returns null for invalid input", () => {
    expect(formatDayOnly("invalid", { timezone: "Europe/Lisbon" })).toBeNull();
  });

  it("formats the festival-timezone calendar day", () => {
    expect(
      formatDayOnly("2024-07-15T22:55:00Z", { timezone: "Europe/Lisbon" }),
    ).toBe("Mon, Jul 15");
  });

  it("folds a set before the cutoff into the previous day's label", () => {
    const label = formatDayOnly("2024-07-16T01:00:00Z", {
      timezone: "Europe/Lisbon",
      dayEndHour: 6,
    });
    expect(label).toBe("Mon, Jul 15");
  });
});

describe("getFestivalDayLabel", () => {
  it("returns null for null input", () => {
    expect(getFestivalDayLabel(null)).toBeNull();
  });

  it("returns null for invalid input", () => {
    expect(getFestivalDayLabel("invalid")).toBeNull();
  });

  it("formats a day-key into a human-readable label", () => {
    expect(getFestivalDayLabel("2024-12-16")).toBe("Monday, Dec 16");
  });
});

describe("getFestivalDayParts", () => {
  it("returns null for null input", () => {
    expect(getFestivalDayParts(null)).toBeNull();
  });

  it("returns null for invalid input", () => {
    expect(getFestivalDayParts("invalid")).toBeNull();
  });

  it("splits a day-key into weekday and day-of-month", () => {
    expect(getFestivalDayParts("2024-12-16")).toEqual({
      weekday: "Mon",
      dayOfMonth: "16",
    });
  });

  it("disambiguates repeated weekdays across a multi-weekend festival", () => {
    expect(getFestivalDayParts("2024-12-13")?.dayOfMonth).toBe("13");
    expect(getFestivalDayParts("2024-12-20")?.dayOfMonth).toBe("20");
  });
});

describe("areFestivalDaysAdjacent", () => {
  it("is true for consecutive calendar days", () => {
    expect(areFestivalDaysAdjacent("2024-12-16", "2024-12-17")).toBe(true);
  });

  it("is true across a month boundary", () => {
    expect(areFestivalDaysAdjacent("2024-11-30", "2024-12-01")).toBe(true);
  });

  it("is false across a gap between festival weekends", () => {
    expect(areFestivalDaysAdjacent("2024-12-19", "2024-12-23")).toBe(false);
  });

  it("is false for invalid input", () => {
    expect(areFestivalDaysAdjacent("invalid", "2024-12-17")).toBe(false);
  });
});
