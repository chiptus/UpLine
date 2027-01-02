import { test as base, type TestEdition } from "./editions";
import { uniqueName } from "../utils/uniqueName";
import { adminClient } from "../utils/supabaseAdmin";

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

export type TestSet = { id: string; name: string };

/** A music set by the edition's artist; pass null times for an untimed set. */
export async function insertSet(
  edition: TestEdition,
  {
    name,
    stageId,
    start,
    end,
  }: {
    name: string;
    stageId: string;
    start: string | null;
    end: string | null;
  },
): Promise<TestSet> {
  const { data: set } = await adminClient
    .from("sets")
    .insert({
      name,
      slug: "",
      set_type: "music",
      festival_edition_id: edition.editionId,
      stage_id: stageId,
      time_start: start,
      time_end: end,
      created_by: edition.ownerId,
    })
    .select("id, name")
    .single()
    .throwOnError();

  await adminClient
    .from("set_artists")
    .insert({ set_id: set.id, artist_id: edition.artist.id })
    .throwOnError();

  return set;
}
