import { TEST_CONFIG } from "../config/test-env";
import { adminClient } from "./supabaseAdmin";
import type { SetDetailData } from "./setDetailData";

export async function insertSetDetail(data: SetDetailData) {
  const { data: owner } = await adminClient
    .from("profiles")
    .select("id")
    .eq("email", TEST_CONFIG.SEEDED_ONBOARDED_USER_EMAIL)
    .single()
    .throwOnError();
  const { data: genre } = await adminClient
    .from("music_genres")
    .select("id")
    .eq("name", data.genre)
    .single()
    .throwOnError();

  await adminClient
    .from("festivals")
    .insert({
      id: data.festivalId,
      name: `[TEST] Set Detail ${data.festivalSlug}`,
      slug: data.festivalSlug,
      published: true,
      timezone: "UTC",
    })
    .throwOnError();
  await adminClient
    .from("festival_editions")
    .insert({
      id: data.editionId,
      festival_id: data.festivalId,
      name: `[TEST] Set Detail ${data.festivalSlug} 2025`,
      slug: "2025",
      year: 2025,
      published: true,
      schedule_reveal_level: "full",
      phase_override: "live",
    })
    .throwOnError();
  await adminClient
    .from("stages")
    .insert({
      ...data.stage,
      slug: "detail-stage",
      festival_edition_id: data.editionId,
    })
    .throwOnError();
  await adminClient
    .from("artists")
    .insert({
      id: data.artist.id,
      name: data.artist.name,
      slug: data.artist.slug,
      spotify_url: data.artist.spotifyUrl,
      soundcloud_url: data.artist.soundcloudUrl,
      added_by: owner.id,
    })
    .throwOnError();
  await adminClient
    .from("artist_music_genres")
    .insert({ artist_id: data.artist.id, music_genre_id: genre.id })
    .throwOnError();

  const sets = [data.timedSet, data.untimedSet];
  await adminClient
    .from("sets")
    .insert(sets.map((set) => toSetRow(set, data, owner.id)))
    .throwOnError();
  await adminClient
    .from("set_artists")
    .insert(sets.map((set) => ({ set_id: set.id, artist_id: data.artist.id })))
    .throwOnError();
}

function toSetRow(
  set: SetDetailData["timedSet"],
  data: SetDetailData,
  ownerId: string,
) {
  return {
    id: set.id,
    name: set.name,
    slug: set.slug,
    time_start: set.start,
    time_end: set.end,
    festival_edition_id: data.editionId,
    stage_id: data.stage.id,
    created_by: ownerId,
  };
}

// Sets go before their stage (no cascade); notes are keyed by set id without a foreign key.
export async function deleteSetDetail(data: SetDetailData) {
  const setIds = [data.timedSet.id, data.untimedSet.id];

  await adminClient
    .from("artist_notes")
    .delete()
    .in("artist_id", setIds)
    .throwOnError();
  await adminClient.from("sets").delete().in("id", setIds).throwOnError();
  await adminClient
    .from("stages")
    .delete()
    .eq("id", data.stage.id)
    .throwOnError();
  await adminClient
    .from("artists")
    .delete()
    .eq("id", data.artist.id)
    .throwOnError();
  await adminClient
    .from("festivals")
    .delete()
    .eq("id", data.festivalId)
    .throwOnError();
}
