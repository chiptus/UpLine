import { describe, expect, it } from "vitest";
import {
  getEffectiveFestivalPhase,
  getFestivalPhase,
  getPhaseStatusText,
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

describe("getPhaseStatusText", () => {
  const NOW = new Date("2026-08-01T12:00:00Z");
  const base = { startDate: "2026-08-10", timezone: TZ };

  it("says the schedule is coming for pre-schedule", () => {
    expect(
      getPhaseStatusText({ ...base, phase: "pre-schedule", now: NOW }),
    ).toBe("Schedule soon");
  });

  it("counts days to go in planning", () => {
    expect(
      getPhaseStatusText({
        ...base,
        phase: "planning",
        now: new Date("2026-08-01T12:00:00Z"),
      }),
    ).toBe("9 days to go");
  });

  it("uses the singular for one day", () => {
    expect(
      getPhaseStatusText({
        ...base,
        phase: "planning",
        now: new Date("2026-08-09T12:00:00Z"),
      }),
    ).toBe("1 day to go");
  });

  it("says starts today at zero days", () => {
    expect(
      getPhaseStatusText({
        ...base,
        phase: "planning",
        now: new Date("2026-08-10T12:00:00Z"),
      }),
    ).toBe("Starts today");
  });

  it("reads the day in the festival timezone, not UTC", () => {
    // 23:30Z Aug 9 is already Aug 10 in Lisbon (UTC+1).
    expect(
      getPhaseStatusText({
        ...base,
        phase: "planning",
        now: new Date("2026-08-09T23:30:00Z"),
      }),
    ).toBe("Starts today");
  });

  it("reads the day in a timezone west of UTC", () => {
    // 03:00Z Aug 10 is still Aug 9 in Los Angeles (UTC-7).
    expect(
      getPhaseStatusText({
        phase: "planning",
        startDate: "2026-08-10",
        timezone: "America/Los_Angeles",
        now: new Date("2026-08-10T03:00:00Z"),
      }),
    ).toBe("1 day to go");
  });

  it("renders nothing without a start date", () => {
    expect(
      getPhaseStatusText({
        ...base,
        startDate: null,
        phase: "planning",
        now: NOW,
      }),
    ).toBeNull();
  });

  it("renders nothing for post-festival and live", () => {
    expect(
      getPhaseStatusText({ ...base, phase: "post-festival", now: NOW }),
    ).toBeNull();
    expect(getPhaseStatusText({ ...base, phase: "live", now: NOW })).toBeNull();
  });
});
