import { test as base } from "@playwright/test";
import { newSignedInPage } from "../utils/login";
import { describeSetDetail, type SetDetailData } from "../utils/setDetailData";
import { deleteSetDetail, insertSetDetail } from "../utils/setDetailRows";

type TestFixtures = {
  /** Opens a signed-in page in its own context, closed when the test ends. */
  newUser: () => ReturnType<typeof newSignedInPage>;
};

type WorkerFixtures = {
  /** A throwaway festival with one timed and one untimed set, removed afterwards. */
  setDetail: SetDetailData;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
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

  newUser: async ({ browser, baseURL, storageState }, provide) => {
    const users: Awaited<ReturnType<typeof newSignedInPage>>[] = [];

    await provide(async () => {
      const user = await newSignedInPage(browser, baseURL, storageState);
      users.push(user);
      return user;
    });

    await Promise.all(users.map(({ context }) => context.close()));
  },
});
