import { test as base } from "@playwright/test";
import { TEST_CONFIG } from "../config/test-env";
import {
  deleteEdition,
  insertEdition,
  type TestEdition,
} from "../utils/editionRows";
import { uniqueSuffix } from "../utils/uniqueName";
import { seededOwnerId } from "../utils/userRows";

type Fixtures = {
  /** A published festival edition with two stages and one artist. */
  edition: TestEdition;
};

export const test = base.extend<Fixtures>({
  // Playwright requires a destructuring pattern even with no dependencies.
  // oxlint-disable-next-line no-empty-pattern
  edition: async ({}, provide) => {
    const ownerId = await seededOwnerId(
      TEST_CONFIG.SEEDED_ONBOARDED_USER_EMAIL,
    );
    const edition = await insertEdition(uniqueSuffix(), ownerId);
    try {
      await provide(edition);
    } finally {
      await deleteEdition(edition);
    }
  },
});
