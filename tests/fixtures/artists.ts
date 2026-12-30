import { test as base } from "@playwright/test";
import { TEST_CONFIG } from "../config/test-env";
import {
  deleteArtist,
  deleteArtistsNamed,
  insertArtist,
} from "../utils/artistRows";
import { uniqueName } from "../utils/uniqueName";
import { seededOwnerId } from "../utils/userRows";

type Fixtures = {
  /** An existing, unarchived artist with a unique name. */
  artist: { id: string; name: string };
  /** A unique artist name; any artist created with it is deleted afterwards. */
  newArtistName: string;
};

export const test = base.extend<Fixtures>({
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
});
