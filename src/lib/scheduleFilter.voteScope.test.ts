import { describe, expect, it } from "vitest";
import { filterScheduleDays } from "./scheduleFilter";
import { baseCriteria, makeDay, makeSet } from "./scheduleFilter.testUtils";

const TIMEZONE = "Europe/Lisbon";

describe("filterScheduleDays", () => {
  describe("vote-type predicate (my-vote chips)", () => {
    it("excludes a set missing from the votes map entirely", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "not-in-map",
                  votes: [{ user_id: "someone-else", vote_type: 2 }],
                }),
              ],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({
          voteTypes: ["mustGo"],
          currentUserId: "me",
        }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets).toHaveLength(0);
    });

    it("under everyone scope, matches a set voted on by any user at all", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "stranger-must-go",
                  votes: [{ user_id: "total-stranger", vote_type: 2 }],
                }),
                makeSet({ id: "unvoted" }),
              ],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({
          voteTypes: ["mustGo"],
          voteScope: "everyone",
          currentUserId: "me",
        }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "stranger-must-go",
      ]);
    });

    it("under group scope, matches a set voted on by any group member", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "group-must-go",
                  votes: [{ user_id: "teammate", vote_type: 2 }],
                }),
                makeSet({
                  id: "outsider-must-go",
                  votes: [{ user_id: "stranger", vote_type: 2 }],
                }),
              ],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({
          voteTypes: ["mustGo"],
          voteScope: "group",
          currentUserId: "me",
          groupMemberIds: new Set(["me", "teammate"]),
        }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "group-must-go",
      ]);
    });

    it("is inert under group scope when groupMemberIds is undefined (still loading)", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [makeSet({ id: "set-1" }), makeSet({ id: "set-2" })],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({
          voteTypes: ["mustGo"],
          voteScope: "group",
          currentUserId: "me",
          groupMemberIds: undefined,
        }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "set-1",
        "set-2",
      ]);
    });
  });
});
