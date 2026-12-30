import { test as base } from "./editions";
import { insertSet, type TestSet } from "../utils/setRows";
import { uniqueName } from "../utils/uniqueName";

type Fixtures = {
  /** A set in `edition` on the North stage, 20:00–21:30 UTC on Aug 8. */
  timedSet: TestSet;
  /** A set in `edition` on the North stage with no start or end time. */
  untimedSet: TestSet;
};

// No teardown: `edition` deletes every set in it.
export const test = base.extend<Fixtures>({
  timedSet: async ({ edition }, provide) => {
    await provide(
      await insertSet(edition, {
        name: uniqueName("E2E Timed Set"),
        stageId: edition.stages.north.id,
        start: "2025-08-08T20:00:00Z",
        end: "2025-08-08T21:30:00Z",
      }),
    );
  },

  untimedSet: async ({ edition }, provide) => {
    await provide(
      await insertSet(edition, {
        name: uniqueName("E2E Untimed Set"),
        stageId: edition.stages.north.id,
        start: null,
        end: null,
      }),
    );
  },
});
