import { describe, expect, it } from "vitest";
import { filterScheduleDays } from "./scheduleFilter";
import { baseCriteria, makeDay, makeSet } from "./scheduleFilter.testUtils";

const TIMEZONE = "Europe/Lisbon";

describe("filterScheduleDays", () => {
  describe("day predicate", () => {
    it("keeps all days when day is 'all'", () => {
      const days = [
        makeDay({ date: "2024-07-15" }),
        makeDay({ date: "2024-07-16" }),
      ];

      const result = filterScheduleDays(days, baseCriteria(), TIMEZONE);

      expect(result.map((day) => day.date)).toEqual([
        "2024-07-15",
        "2024-07-16",
      ]);
      expect(result[0].stages).toHaveLength(1);
      expect(result[1].stages).toHaveLength(1);
    });

    it("keeps the matching day's stages and empties non-matching days", () => {
      const days = [
        makeDay({ date: "2024-07-15" }),
        makeDay({ date: "2024-07-16" }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ day: "2024-07-15" }),
        TIMEZONE,
      );

      expect(result).toHaveLength(2);
      expect(result[0].date).toBe("2024-07-15");
      expect(result[0].stages).toHaveLength(1);
      expect(result[1].date).toBe("2024-07-16");
      expect(result[1].stages).toEqual([]);
    });
  });

  describe("stage predicate", () => {
    it("keeps all stages when the selection is empty", () => {
      const days = [
        makeDay({
          stages: [
            { id: "stage-1", name: "Main Stage", stage_order: 1, sets: [] },
            { id: "stage-2", name: "Second Stage", stage_order: 2, sets: [] },
          ],
        }),
      ];

      const result = filterScheduleDays(days, baseCriteria(), TIMEZONE);

      expect(result[0].stages.map((s) => s.id)).toEqual(["stage-1", "stage-2"]);
    });

    it("matches stages by id, dropping unselected stages", () => {
      const days = [
        makeDay({
          stages: [
            { id: "stage-1", name: "Main Stage", stage_order: 1, sets: [] },
            { id: "stage-2", name: "Second Stage", stage_order: 2, sets: [] },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ stages: ["stage-2"] }),
        TIMEZONE,
      );

      expect(result[0].stages.map((s) => s.id)).toEqual(["stage-2"]);
    });
  });

  describe("combinations", () => {
    it("applies day, time and stage predicates together", () => {
      const days = [
        makeDay({
          date: "2024-07-15",
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "morning-set",
                  startTime: new Date("2024-07-15T10:00:00Z"),
                }),
                makeSet({
                  id: "evening-set",
                  startTime: new Date("2024-07-15T22:00:00Z"),
                }),
              ],
            },
            {
              id: "stage-2",
              name: "Second Stage",
              stage_order: 2,
              sets: [
                makeSet({
                  id: "other-stage-morning-set",
                  startTime: new Date("2024-07-15T10:00:00Z"),
                }),
              ],
            },
          ],
        }),
        makeDay({ date: "2024-07-16" }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({
          day: "2024-07-15",
          time: "morning",
          stages: ["stage-1"],
        }),
        TIMEZONE,
      );

      expect(result).toHaveLength(2);
      expect(result[0].stages).toHaveLength(1);
      expect(result[0].stages[0].id).toBe("stage-1");
      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "morning-set",
      ]);
      expect(result[1].stages).toEqual([]);
    });

    it("does not mutate the input", () => {
      const days = [makeDay()];
      const snapshot = JSON.parse(JSON.stringify(days));

      filterScheduleDays(
        days,
        baseCriteria({ day: "2024-07-16", time: "morning", stages: ["x"] }),
        TIMEZONE,
      );

      expect(JSON.parse(JSON.stringify(days))).toEqual(snapshot);
    });
  });
});
