import { describe, expect, it } from "vitest";
import { convertLocalTimeToUTC, toDatetimeLocalInTimeZone } from "./timeUtils";

describe("convertLocalTimeToUTC", () => {
  it("returns null for undefined input", () => {
    expect(convertLocalTimeToUTC(undefined, "America/New_York")).toBeNull();
  });

  it("returns null for empty string", () => {
    expect(convertLocalTimeToUTC("", "America/New_York")).toBeNull();
  });

  it("converts local time to UTC", () => {
    const result = convertLocalTimeToUTC(
      "2024-12-15 14:30:00",
      "America/New_York",
    );
    expect(result).toBeTruthy();
    if (result) {
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    }
  });

  it("handles different timezones", () => {
    const resultNY = convertLocalTimeToUTC(
      "2024-12-15 14:30:00",
      "America/New_York",
    );
    const resultLA = convertLocalTimeToUTC(
      "2024-12-15 14:30:00",
      "America/Los_Angeles",
    );
    expect(resultNY).toBeTruthy();
    expect(resultLA).toBeTruthy();
    expect(resultNY).not.toBe(resultLA);
  });

  it("handles UTC timezone", () => {
    const result = convertLocalTimeToUTC("2024-12-15 14:30:00", "UTC");
    expect(result).toBeTruthy();
  });

  it("returns null for invalid date string", () => {
    const result = convertLocalTimeToUTC("invalid-date", "America/New_York");
    expect(result).toBeNull();
  });

  it("handles different date formats", () => {
    const result1 = convertLocalTimeToUTC(
      "2024-12-15T14:30:00",
      "America/New_York",
    );
    const result2 = convertLocalTimeToUTC(
      "2024-12-15 14:30:00",
      "America/New_York",
    );
    expect(result1).toBeTruthy();
    expect(result2).toBeTruthy();
  });

  it("handles a DST boundary correctly", () => {
    // US DST starts 2024-03-10: 2:00 AM local jumps to 3:00 AM (EST -05:00 -> EDT -04:00).
    const beforeDst = convertLocalTimeToUTC(
      "2024-03-10 01:30:00",
      "America/New_York",
    );
    const afterDst = convertLocalTimeToUTC(
      "2024-03-10 03:30:00",
      "America/New_York",
    );
    expect(beforeDst).toBe("2024-03-10T06:30:00.000Z");
    expect(afterDst).toBe("2024-03-10T07:30:00.000Z");
  });
});

describe("toDatetimeLocalInTimeZone", () => {
  it("returns empty string for null input", () => {
    expect(toDatetimeLocalInTimeZone(null, "Europe/Lisbon")).toBe("");
  });

  it("returns empty string for invalid input", () => {
    expect(toDatetimeLocalInTimeZone("invalid", "Europe/Lisbon")).toBe("");
  });

  it("converts UTC ISO string to a festival-zone datetime-local string", () => {
    // 14:00 UTC is 14:00 in Lisbon (WET, UTC+0 in December).
    const result = toDatetimeLocalInTimeZone(
      "2024-12-15T14:00:00Z",
      "Europe/Lisbon",
    );
    expect(result).toBe("2024-12-15T14:00");
  });

  it("is independent of the machine's local zone", () => {
    const lisbon = toDatetimeLocalInTimeZone(
      "2024-12-15T14:00:00Z",
      "Europe/Lisbon",
    );
    const newYork = toDatetimeLocalInTimeZone(
      "2024-12-15T14:00:00Z",
      "America/New_York",
    );
    expect(lisbon).not.toBe(newYork);
  });

  it("round-trips with convertLocalTimeToUTC", () => {
    const original = "2024-12-15T14:00:00.000Z";
    const local = toDatetimeLocalInTimeZone(original, "America/New_York");
    const backToUtc = convertLocalTimeToUTC(local, "America/New_York");
    expect(backToUtc).toBe(original);
  });
});
