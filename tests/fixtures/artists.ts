import { test as base } from "@playwright/test";
import { TEST_CONFIG } from "../config/test-env";
import { uniqueName } from "../utils/uniqueName";
import { seededOwnerId } from "./users";
import { adminClient } from "../utils/supabaseAdmin";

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

export async function insertArtist(name: string, ownerId: string) {
  const { data } = await adminClient
    .from("artists")
    .insert({ name, slug: "", added_by: ownerId })
    .select("id, name")
    .single()
    .throwOnError();
  return data;
}

export async function deleteArtist(id: string) {
  await adminClient.from("artists").delete().eq("id", id).throwOnError();
}

/** Removes every artist with this name, archived or not. */
export async function deleteArtistsNamed(name: string) {
  await adminClient.from("artists").delete().eq("name", name).throwOnError();
}
