// commit_schedule: rejecting a commit made against a stale watermark.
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
  "commit_schedule: aborts and applies nothing when the edition changed since the watermark was computed (#42)",
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const slug = `test-stale-watermark-${Date.now()}`;
    const setName = `Stale Watermark Set ${slug}`;

    const staleWatermark = await getWatermark(db, editionId);

    // Simulate a concurrent edit landing after Analyse: create an unrelated
    // set, which changes the edition's watermark.
    const { data: concurrentSet, error: concurrentSetError } = await db
      .from("sets")
      .insert({
        festival_edition_id: editionId,
        name: "Concurrent Edit",
        slug: `concurrent-edit-${Date.now()}`,
        created_by: userId,
      })
      .select("id")
      .single();
    assertEquals(concurrentSetError, null);
    assertExists(concurrentSet);

    const { data, error } = await callCommitSchedule(db, {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: staleWatermark,
      p_artists_to_create: [{ name: "Stale Watermark Artist", slug }],
      p_stages_to_create: [],
      p_sets_to_create: [
        {
          name: setName,
          description: null,
          stageName: null,
          timeStart: null,
          timeEnd: null,
          artistSlugs: [slug],
        },
      ],
      p_sets_to_update: [],
      p_set_ids_to_archive: [],
    });

    assertExists(error, "expected commit_schedule to reject a stale watermark");
    assertEquals(
      error.message.startsWith("edition_changed_since_analyse:"),
      true,
      `expected the edition_changed_since_analyse marker, got: ${error.message}`,
    );
    assertEquals(data, null);

    // Nothing from the rejected commit was applied — same transaction.
    const { data: artist } = await db
      .from("artists")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    assertEquals(artist, null);

    const { data: sets } = await db
      .from("sets")
      .select("id")
      .eq("festival_edition_id", editionId)
      .eq("name", setName);
    assertEquals(sets?.length, 0);

    // Cleanup
    await db.from("sets").delete().eq("id", concurrentSet!.id);
  },
);
