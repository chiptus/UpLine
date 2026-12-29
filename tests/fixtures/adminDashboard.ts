import { test as base, expect, type Page } from "@playwright/test";
import { TEST_CONFIG } from "../config/test-env";
import { generateTestEmail, submitOtpSignIn } from "../utils/login";
import {
  deleteArtist,
  deleteArtistsNamed,
  deleteEdition,
  insertArtist,
  insertEdition,
  insertSet,
  type TestEdition,
  type TestSet,
} from "../utils/adminDashboardRows";
import {
  deleteUser,
  insertUser,
  seededOwnerId,
} from "../utils/adminDashboardUsers";

type Fixtures = {
  /** `page`, signed in as a fresh user with the `admin` role. */
  adminPage: Page;
  /** `page`, signed in as a fresh user with the `super_admin` role. */
  superAdminPage: Page;
  /** `page`, signed in as a fresh user with no admin role. */
  voterPage: Page;
  /** An existing, unarchived artist with a unique name. */
  artist: { id: string; name: string };
  /** A unique artist name; any artist created with it is deleted afterwards. */
  newArtistName: string;
  /** A published festival edition with two stages and one artist. */
  edition: TestEdition;
  /** A set in `edition` on the North stage, 20:00–21:30 UTC on Aug 8. */
  timedSet: TestSet;
  /** A set in `edition` on the North stage with no start or end time. */
  untimedSet: TestSet;
};

export const test = base.extend<Fixtures>({
  adminPage: async ({ page }, provide) => {
    await signInAsNewUser(page, "admin", provide);
  },

  superAdminPage: async ({ page }, provide) => {
    await signInAsNewUser(page, "super_admin", provide);
  },

  voterPage: async ({ page }, provide) => {
    await signInAsNewUser(page, null, provide);
  },

  // Playwright requires a destructuring pattern even with no dependencies.
  // oxlint-disable-next-line no-empty-pattern
  artist: async ({}, provide) => {
    const ownerId = await seededOwnerId(
      TEST_CONFIG.SEEDED_ONBOARDED_USER_EMAIL,
    );
    const artist = await insertArtist(uniqueName("E2E Artist"), ownerId);
    try {
      await provide(artist);
    } finally {
      // By id, because the rename test changes the name.
      await deleteArtist(artist.id);
    }
  },

  // oxlint-disable-next-line no-empty-pattern
  newArtistName: async ({}, provide) => {
    const name = uniqueName("E2E New Artist");
    try {
      await provide(name);
    } finally {
      await deleteArtistsNamed(name);
    }
  },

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

  // Removed with `edition`, which deletes every set in it.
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

/** A name no other test or earlier run uses, so tests can share a database. */
export function uniqueName(label: string) {
  return `${label} ${uniqueSuffix()}`;
}

async function signInAsNewUser(
  page: Page,
  role: "admin" | "super_admin" | null,
  provide: (page: Page) => Promise<void>,
) {
  const email = generateTestEmail(`${role ?? "voter"}-${uniqueSuffix()}`);
  const userId = await insertUser(email, role);
  try {
    await submitOtpSignIn(page, email);
    await expect(page.getByRole("button", { name: /user menu/i })).toBeVisible({
      timeout: 15000,
    });
    await provide(page);
  } finally {
    await deleteUser(userId);
  }
}

function uniqueSuffix() {
  return crypto.randomUUID().slice(0, 8);
}
