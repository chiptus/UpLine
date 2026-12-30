import { describe, expect, it } from "vitest";
import { filterScheduleDays } from "./scheduleFilter";
import { baseCriteria, makeDay, makeSet } from "./scheduleFilter.testUtils";

const TIMEZONE = "Europe/Lisbon";

describe("filterScheduleDays", () => {
  describe("time-of-day predicate (festival timezone buckets)", () => {
    it("keeps sets in the morning bucket (6-12 festival hour)", () => {
      // 10:00 UTC is 11:00 in Lisbon (WEST, UTC+1 in July) - morning.
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [makeSet({ startTime: new Date("2024-07-15T10:00:00Z") })],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ time: "morning" }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets).toHaveLength(1);
    });

    it("drops sets outside the requested bucket", () => {
      // 22:00 UTC is 23:00 in Lisbon in July - evening, not morning.
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [makeSet({ startTime: new Date("2024-07-15T22:00:00Z") })],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ time: "morning" }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets).toHaveLength(0);
    });

    it("computes buckets in the festival timezone, not UTC", () => {
      // 23:30 UTC on Jul 15 is 00:30 on Jul 16 in Lisbon (WEST, UTC+1) - morning-adjacent
      // "night" hour 0, which is neither morning, afternoon nor evening.
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [makeSet({ startTime: new Date("2024-07-15T23:30:00Z") })],
            },
          ],
        }),
      ];

      const morning = filterScheduleDays(
        days,
        baseCriteria({ time: "morning" }),
        TIMEZONE,
      );
      const evening = filterScheduleDays(
        days,
        baseCriteria({ time: "evening" }),
        TIMEZONE,
      );

      expect(morning[0].stages[0].sets).toHaveLength(0);
      expect(evening[0].stages[0].sets).toHaveLength(0);
    });

    it("passes sets without a startTime through unfiltered", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [makeSet({ startTime: undefined })],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ time: "evening" }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets).toHaveLength(1);
    });

    it("keeps all sets when time is 'all'", () => {
      const days = [makeDay()];

      const result = filterScheduleDays(days, baseCriteria(), TIMEZONE);

      expect(result[0].stages[0].sets).toHaveLength(1);
    });
  });
});
