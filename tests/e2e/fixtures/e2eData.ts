import { test as base } from "@playwright/test";
import {
  assertSafeE2eTarget,
  deleteE2eRows,
  e2eRunPrefix,
} from "../../utils/e2eData";

type E2eDataFixtures = {
  /** Namespaces a name for this test so reruns and parallel workers never collide. */
  e2eName: (name: string) => string;
};

/**
 * Specs that create artists or sets import `test` from here instead of
 * `@playwright/test`. Teardown runs even when the test fails, which a plain
 * `afterEach` hook does not guarantee for the fixture's own setup.
 */
export const test = base.extend<E2eDataFixtures>({
  // Playwright reads fixture dependencies from the destructured first argument, so it must be a pattern.
  e2eName:
    // oxlint-disable-next-line no-empty-pattern
    async ({}, provide, testInfo) => {
      assertSafeE2eTarget();
      const prefix = e2eRunPrefix(testInfo.testId, testInfo.retry);

      await provide((name) => `${prefix}${name}`);

      await deleteE2eRows(prefix);
    },
});

export { expect } from "@playwright/test";
