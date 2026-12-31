// commit_schedule: how new sets store their times and TBA status.
// How to run these: see testHelpers.ts.

import { assertEquals, assertExists } from "jsr:@std/assert@1";
import {
  adminClient,
  callCommitSchedule,
  getTestEditionId,
  getTestUserId,
  getWatermark,
} from "./testHelpers.ts";

Deno.test(
  "commit_schedule: midnight-crossing times stored correctly",
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const slug = `test-midnight-${Date.now()}`;

    await db
      .from("artists")
      .insert({ name: "Late Night DJ", slug, added_by: userId });

    const { error } = await callCommitSchedule(db, {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [
        {
          name: "Late Night Set",
          description: null,
          stageName: null,
          timeStart: "2026-07-11T23:00:00.000Z",
          timeEnd: "2026-07-12T01:00:00.000Z",
          artistSlugs: [slug],
        },
      ],
      p_sets_to_update: [],
      p_set_ids_to_archive: [],
    });

    assertEquals(error, null);

    const { data: sets } = await db
      .from("sets")
      .select("id, time_start, time_end, set_artists(artist_id, artists(slug))")
      .eq("festival_edition_id", editionId)
      .eq("name", "Late Night Set");

    assertExists(sets?.[0]);
    assertEquals(sets![0].time_start, "2026-07-11T23:00:00+00:00");
    assertEquals(sets![0].time_end, "2026-07-12T01:00:00+00:00");

    // Cleanup
    await db.from("sets").delete().eq("id", sets![0].id);
    await db.from("artists").delete().eq("slug", slug);
  },
);

Deno.test(
  'commit_schedule: date-only create stores midnight + status "tba"',
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const slug = `test-tba-create-${Date.now()}`;
    const setName = `TBA Create Set ${slug}`;

    await db
      .from("artists")
      .insert({ name: "TBA Create Artist", slug, added_by: userId });

    const { error } = await db.rpc("commit_schedule", {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [
        {
          name: setName,
          description: null,
          stageName: null,
          timeStart: "2026-07-11T00:00:00.000Z",
          timeEnd: null,
          status: "tba",
          artistSlugs: [slug],
        },
      ],
      p_sets_to_update: [],
      p_set_ids_to_archive: [],
    });

    assertEquals(error, null);

    const { data: sets } = await db
      .from("sets")
      .select("id, time_start, time_end, status")
      .eq("festival_edition_id", editionId)
      .eq("name", setName);

    assertExists(sets?.[0]);
    assertEquals(sets![0].time_start, "2026-07-11T00:00:00+00:00");
    assertEquals(sets![0].time_end, null);
    assertEquals(sets![0].status, "tba");

    // Cleanup
    await db.from("sets").delete().eq("id", sets![0].id);
    await db.from("artists").delete().eq("slug", slug);
  },
);

Deno.test(
  'commit_schedule: dateless create stores status "tba" with no time_start',
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const slug = `test-tba-dateless-${Date.now()}`;
    const setName = `TBA Dateless Set ${slug}`;

    await db
      .from("artists")
      .insert({ name: "TBA Dateless Artist", slug, added_by: userId });

    const { error } = await db.rpc("commit_schedule", {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [
        {
          name: setName,
          description: null,
          stageName: null,
          timeStart: null,
          timeEnd: null,
          status: "tba",
          artistSlugs: [slug],
        },
      ],
      p_sets_to_update: [],
      p_set_ids_to_archive: [],
    });

    assertEquals(error, null);

    const { data: sets } = await db
      .from("sets")
      .select("id, time_start, time_end, status")
      .eq("festival_edition_id", editionId)
      .eq("name", setName);

    assertExists(sets?.[0]);
    assertEquals(sets![0].time_start, null);
    assertEquals(sets![0].time_end, null);
    assertEquals(sets![0].status, "tba");

    // Cleanup
    await db.from("sets").delete().eq("id", sets![0].id);
    await db.from("artists").delete().eq("slug", slug);
  },
);
