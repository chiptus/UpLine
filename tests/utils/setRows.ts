import { adminClient } from "./supabaseAdmin";
import type { TestEdition } from "./editionRows";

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
