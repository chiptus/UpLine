import { describe, expect, it } from "vitest";
import {
  getEffectiveFestivalPhase,
  getFestivalPhase,
  getCountdownText,
  phaseInputFromEdition,
  type FestivalPhase,
  type FestivalPhaseInput,
} from "./festivalPhase";

// Europe/Lisbon is UTC+1 (WEST) in August, so these calendar boundaries land
// on the previous UTC day — the festival-tz evaluation is what makes the phase
// correct for a viewer whose zone reads a different calendar day.
//   start_date 2025-08-01, end_date 2025-08-03
//   liveStart = 2025-07-31 00:00 Lisbon = 2025-07-30T23:00:00Z
//   liveEnd   = 2025-08-04 06:00 Lisbon = 2025-08-04T05:00:00Z
const TZ = "Europe/Lisbon";
const LIVE_START = "2025-07-30T23:00:00.000Z";
const LIVE_END = "2025-08-04T05:00:00.000Z";

function phase(overrides: Partial<FestivalPhaseInput>): FestivalPhase {
  return getFestivalPhase({
    revealLevel: "full",
    startDate: "2025-08-01",
    endDate: "2025-08-03",
    timezone: TZ,
    now: new Date(LIVE_START),
    ...overrides,
  });
}

describe("getFestivalPhase", () => {
  it("draft is Pre-Schedule regardless of dates or now", () => {
    expect(
      phase({ revealLevel: "draft", now: new Date("2025-08-02T12:00:00Z") }),
    ).toBe("pre-schedule");
    expect(
      phase({
        revealLevel: "draft",
        startDate: null,
        endDate: null,
        now: new Date("2030-01-01T00:00:00Z"),
      }),
    ).toBe("pre-schedule");
  });

  it("non-draft before liveStart is Planning", () => {
    expect(phase({ now: new Date("2025-07-30T22:59:59Z") })).toBe("planning");
  });

  it("is Live at the exact liveStart boundary (inclusive)", () => {
    // 2025-07-30T23:00:00Z is still July 30 in UTC but July 31 in Lisbon.
    expect(phase({ now: new Date(LIVE_START) })).toBe("live");
  });

  it("is Live between the boundaries", () => {
    expect(phase({ now: new Date("2025-08-02T12:00:00Z") })).toBe("live");
  });

  it("is Live at the exact liveEnd boundary (inclusive)", () => {
    expect(phase({ now: new Date(LIVE_END) })).toBe("live");
  });

  it("is Post-Festival just after liveEnd", () => {
    expect(phase({ now: new Date("2025-08-04T05:00:00.001Z") })).toBe(
      "post-festival",
    );
  });

  it("NULL start_date never reaches Live/Post (stays Planning)", () => {
    expect(
      phase({ startDate: null, now: new Date("2030-01-01T00:00:00Z") }),
    ).toBe("planning");
  });

  it("NULL end_date keeps Live and never flips to Post", () => {
    expect(
      phase({ endDate: null, now: new Date("2030-01-01T00:00:00Z") }),
    ).toBe("live");
  });

  it("degrades an unparseable start_date to Planning instead of throwing", () => {
    expect(
      phase({ startDate: "not-a-date", now: new Date("2030-01-01T00:00:00Z") }),
    ).toBe("planning");
  });

  it("degrades an unparseable end_date to Live (never Post)", () => {
    expect(
      phase({ endDate: "not-a-date", now: new Date("2030-01-01T00:00:00Z") }),
    ).toBe("live");
  });
});

describe("getEffectiveFestivalPhase", () => {
  const derivedCases: Array<{
    label: string;
    input: Partial<FestivalPhaseInput>;
    derived: FestivalPhase;
  }> = [
    {
      label: "Pre-Schedule",
      input: { revealLevel: "draft" },
      derived: "pre-schedule",
    },
    {
      label: "Planning",
      input: { now: new Date("2025-07-30T22:59:59Z") },
      derived: "planning",
    },
    {
      label: "Live",
      input: { now: new Date("2025-08-02T12:00:00Z") },
      derived: "live",
    },
    {
      label: "Post-Festival",
      input: { now: new Date("2025-08-04T05:00:00.001Z") },
      derived: "post-festival",
    },
  ];

  const allPhases: FestivalPhase[] = [
    "pre-schedule",
    "planning",
    "live",
    "post-festival",
  ];

  for (const { label, input, derived } of derivedCases) {
    for (const override of allPhases) {
      it(`a non-null override (${override}) wins over derived ${label}`, () => {
        expect(
          getEffectiveFestivalPhase({
            override,
            derivedInput: {
              revealLevel: "full",
              startDate: "2025-08-01",
              endDate: "2025-08-03",
              timezone: TZ,
              now: new Date(LIVE_START),
              ...input,
            },
          }),
        ).toBe(override);
      });
    }

    it(`a null override falls through to derived ${label}`, () => {
      expect(
        getEffectiveFestivalPhase({
          override: null,
          derivedInput: {
            revealLevel: "full",
            startDate: "2025-08-01",
            endDate: "2025-08-03",
            timezone: TZ,
            now: new Date(LIVE_START),
            ...input,
          },
        }),
      ).toBe(derived);
    });
  }
});

describe("phaseInputFromEdition", () => {
  const NOW = new Date(LIVE_START);

  it("passes through a fully-populated edition", () => {
    expect(
      phaseInputFromEdition({
        edition: {
          schedule_reveal_level: "full",
          start_date: "2025-08-01",
          end_date: "2025-08-03",
          phase_override: "live",
        },
        timezone: TZ,
        now: NOW,
      }),
    ).toEqual({
      override: "live",
      derivedInput: {
        revealLevel: "full",
        startDate: "2025-08-01",
        endDate: "2025-08-03",
        timezone: TZ,
        now: NOW,
      },
    });
  });

  it("defaults a missing reveal level to draft", () => {
    expect(
      phaseInputFromEdition({
        edition: { start_date: null, end_date: null, phase_override: null },
        timezone: TZ,
        now: NOW,
      }).derivedInput.revealLevel,
    ).toBe("draft");
  });

  it("defaults missing dates to null", () => {
    const { derivedInput } = phaseInputFromEdition({
      edition: { schedule_reveal_level: "full", phase_override: null },
      timezone: TZ,
      now: NOW,
    });
    expect(derivedInput.startDate).toBeNull();
    expect(derivedInput.endDate).toBeNull();
  });

  it("defaults a missing override to null", () => {
    expect(
      phaseInputFromEdition({
        edition: { schedule_reveal_level: "full" },
        timezone: TZ,
        now: NOW,
      }).override,
    ).toBeNull();
  });
});

describe("getCountdownText", () => {
  const NOW = new Date("2026-08-01T12:00:00Z");
  const base = { phase: "planning" as const, timezone: TZ, now: NOW };

  it("counts days while the start is under 90 days away", () => {
    expect(getCountdownText({ ...base, startDate: "2026-08-10" })).toBe(
      "9 days to go",
    );
    expect(getCountdownText({ ...base, startDate: "2026-10-29" })).toBe(
      "89 days to go",
    );
  });

  it("uses the singular for one day", () => {
    expect(getCountdownText({ ...base, startDate: "2026-08-02" })).toBe(
      "1 day to go",
    );
  });

  it("switches to months at exactly 90 days", () => {
    expect(getCountdownText({ ...base, startDate: "2026-10-30" })).toBe(
      "3 months to go",
    );
    expect(getCountdownText({ ...base, startDate: "2027-06-30" })).toBe(
      "11 months to go",
    );
  });

  it("switches to years from a year out", () => {
    expect(getCountdownText({ ...base, startDate: "2027-08-01" })).toBe(
      "1 year to go",
    );
    expect(getCountdownText({ ...base, startDate: "2028-12-01" })).toBe(
      "2 years to go",
    );
  });

  it("never shows a zero-unit label at leap-day and month-end boundaries", () => {
    expect(
      getCountdownText({
        ...base,
        now: new Date("2028-02-29T12:00:00Z"),
        startDate: "2029-02-28",
      }),
    ).toBe("1 year to go");
    expect(
      getCountdownText({
        ...base,
        now: new Date("2027-01-31T12:00:00Z"),
        startDate: "2027-04-30",
      }),
    ).toBe("89 days to go");
  });

  it("also counts down while the schedule is unrevealed", () => {
    expect(
      getCountdownText({
        ...base,
        phase: "pre-schedule",
        startDate: "2026-08-10",
      }),
    ).toBe("9 days to go");
  });

  it("reads the day in the festival timezone, not UTC", () => {
    // 23:30Z Aug 9 is already Aug 10 in Lisbon (UTC+1).
    expect(
      getCountdownText({
        ...base,
        startDate: "2026-08-11",
        now: new Date("2026-08-09T23:30:00Z"),
      }),
    ).toBe("1 day to go");
  });

  it("reads the day in a timezone west of UTC", () => {
    // 03:00Z Aug 10 is still Aug 9 in Los Angeles (UTC-7).
    expect(
      getCountdownText({
        ...base,
        timezone: "America/Los_Angeles",
        startDate: "2026-08-10",
        now: new Date("2026-08-10T03:00:00Z"),
      }),
    ).toBe("1 day to go");
  });

  it("renders nothing without a usable or future start date", () => {
    expect(getCountdownText({ ...base, startDate: null })).toBeNull();
    expect(getCountdownText({ ...base, startDate: "not-a-date" })).toBeNull();
    expect(getCountdownText({ ...base, startDate: "2026-08-01" })).toBeNull();
  });

  it("renders nothing for live and post-festival", () => {
    expect(
      getCountdownText({ ...base, phase: "live", startDate: "2026-08-10" }),
    ).toBeNull();
    expect(
      getCountdownText({
        ...base,
        phase: "post-festival",
        startDate: "2026-08-10",
      }),
    ).toBeNull();
  });
});
