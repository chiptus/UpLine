import { test as base } from "@playwright/test";
import { TEST_CONFIG } from "../config/test-env";
import { uniqueSuffix } from "../utils/uniqueName";
import { seededOwnerId } from "./users";
import { adminClient } from "../utils/supabaseAdmin";
import { deleteArtistsNamed, insertArtist } from "./artists";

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

export type TestEdition = Awaited<ReturnType<typeof insertEdition>>;

/**
 * A published festival with one edition, two stages and one artist, in UTC so
 * expected times don't depend on the machine's zone. The edition is fully
 * revealed and live, so signed-out visitors see every set's stage and time.
 */
export async function insertEdition(suffix: string, ownerId: string) {
  const festivalSlug = `e2e-admin-${suffix}`;
  const { data: festival } = await adminClient
    .from("festivals")
    .insert({
      name: `E2E Admin Festival ${suffix}`,
      slug: festivalSlug,
      published: true,
      timezone: "UTC",
    })
    .select("id")
    .single()
    .throwOnError();

  // The caller only cleans up once this returns, so undo a half-made edition here.
  try {
    return await insertEditionContents(
      festival.id,
      festivalSlug,
      suffix,
      ownerId,
    );
  } catch (setupError) {
    await deleteFestivalRows(festival.id, suffix);
    throw setupError;
  }
}

async function insertEditionContents(
  festivalId: string,
  festivalSlug: string,
  suffix: string,
  ownerId: string,
) {
  const { data: edition } = await adminClient
    .from("festival_editions")
    .insert({
      festival_id: festivalId,
      name: `E2E Admin Edition ${suffix}`,
      slug: "2025",
      year: 2025,
      published: true,
      schedule_reveal_level: "full",
      phase_override: "live",
    })
    .select("id")
    .single()
    .throwOnError();

  const { data: stages } = await adminClient
    .from("stages")
    .insert(
      ["North", "South"].map((side) => ({
        name: `${side} Stage ${suffix}`,
        slug: `${side.toLowerCase()}-stage`,
        festival_edition_id: edition.id,
      })),
    )
    .select("id, name")
    .throwOnError();

  const artist = await insertArtist(lineupArtistName(suffix), ownerId);

  return {
    festivalId,
    editionId: edition.id,
    ownerId,
    adminSetsPath: `/admin/festivals/${festivalSlug}/editions/2025/sets`,
    publicSetsPath: `/festivals/${festivalSlug}/editions/2025/sets`,
    stages: {
      north: stageNamed(stages, "North"),
      south: stageNamed(stages, "South"),
    },
    artist,
  };
}

/** Stages have no foreign key to their edition, so they're deleted first. */
async function deleteFestivalRows(festivalId: string, suffix: string) {
  const { data: editions } = await adminClient
    .from("festival_editions")
    .select("id")
    .eq("festival_id", festivalId)
    .throwOnError();
  await adminClient
    .from("stages")
    .delete()
    .in(
      "festival_edition_id",
      editions.map(({ id }) => id),
    )
    .throwOnError();
  await deleteArtistsNamed(lineupArtistName(suffix));
  await adminClient
    .from("festivals")
    .delete()
    .eq("id", festivalId)
    .throwOnError();
}

function lineupArtistName(suffix: string) {
  return `E2E Lineup Artist ${suffix}`;
}

function stageNamed(stages: { id: string; name: string }[], side: string) {
  const stage = stages.find(({ name }) => name.startsWith(side));
  if (!stage) throw new Error(`Fixture stage ${side} was not created`);
  return stage;
}

/** Sets have no cascade from their stage, so they go first. */
export async function deleteEdition(edition: TestEdition) {
  await adminClient
    .from("sets")
    .delete()
    .eq("festival_edition_id", edition.editionId)
    .throwOnError();
  await adminClient
    .from("stages")
    .delete()
    .eq("festival_edition_id", edition.editionId)
    .throwOnError();
  await adminClient
    .from("artists")
    .delete()
    .eq("id", edition.artist.id)
    .throwOnError();
  await adminClient
    .from("festivals")
    .delete()
    .eq("id", edition.festivalId)
    .throwOnError();
}
