import { test as base } from "./newUser";
import { describeSetDetail, type SetDetailData } from "../utils/setDetailData";
import { deleteSetDetail, insertSetDetail } from "../utils/setDetailRows";

type WorkerFixtures = {
  /** A throwaway festival with one timed and one untimed set, removed afterwards. */
  setDetail: SetDetailData;
};

export const test = base.extend<object, WorkerFixtures>({
  setDetail: [
    // Playwright requires a destructuring pattern even with no dependencies.
    // oxlint-disable-next-line no-empty-pattern
    async ({}, provide) => {
      const data = describeSetDetail();
      try {
        await insertSetDetail(data);
        await provide(data);
      } finally {
        await deleteSetDetail(data);
      }
    },
    { scope: "worker" },
  ],
});
