import { describe, expect, it } from "vitest";
import { filterScheduleDays } from "./scheduleFilter";
import { baseCriteria, makeDay, makeSet } from "./scheduleFilter.testUtils";

const TIMEZONE = "Europe/Lisbon";

describe("filterScheduleDays", () => {
  describe("vote-type predicate (my-vote chips)", () => {
    it("keeps all sets when no vote types are selected", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "set-1",
                  votes: [{ user_id: "me", vote_type: 2 }],
                }),
                makeSet({ id: "set-2" }),
              ],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ voteTypes: [], currentUserId: "me" }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "set-1",
        "set-2",
      ]);
    });

    it("keeps only sets matching a single selected vote type (me scope)", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "must-go-set",
                  votes: [{ user_id: "me", vote_type: 2 }],
                }),
                makeSet({
                  id: "interested-set",
                  votes: [{ user_id: "me", vote_type: 1 }],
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
          voteScope: "me",
          currentUserId: "me",
        }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "must-go-set",
      ]);
    });

    it("OR-s together a union of selected vote types", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "must-go-set",
                  votes: [{ user_id: "me", vote_type: 2 }],
                }),
                makeSet({
                  id: "interested-set",
                  votes: [{ user_id: "me", vote_type: 1 }],
                }),
                makeSet({
                  id: "wont-go-set",
                  votes: [{ user_id: "me", vote_type: -1 }],
                }),
              ],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({
          voteTypes: ["mustGo", "interested"],
          currentUserId: "me",
        }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "must-go-set",
        "interested-set",
      ]);
    });

    it("excludes a set with no vote when the filter is active", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [makeSet({ id: "unvoted-set" })],
            },
          ],
        }),
      ];

      const result = filterScheduleDays(
        days,
        baseCriteria({ voteTypes: ["mustGo"], currentUserId: "me" }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets).toHaveLength(0);
    });

    it("is inert when currentUserId is undefined (no viewer identity)", () => {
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
        baseCriteria({ voteTypes: ["mustGo"], currentUserId: undefined }),
        TIMEZONE,
      );

      expect(result[0].stages[0].sets.map((s) => s.id)).toEqual([
        "set-1",
        "set-2",
      ]);
    });

    it("excludes a set whose vote value is unrecognized", () => {
      const days = [
        makeDay({
          stages: [
            {
              id: "stage-1",
              name: "Main Stage",
              stage_order: 1,
              sets: [
                makeSet({
                  id: "weird-vote-set",
                  votes: [{ user_id: "me", vote_type: 0 }],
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
  });
});
