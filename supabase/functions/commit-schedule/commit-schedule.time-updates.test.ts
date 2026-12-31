// commit_schedule: how updates change or keep a set's time and status.
// How to run these: see testHelpers.ts.

import { assertEquals } from "jsr:@std/assert@1";
import {
  adminClient,
  getTestEditionId,
  getTestUserId,
  getWatermark,
} from "./testHelpers.ts";

Deno.test(
  "commit_schedule: an explicit real time always resets status to confirmed, and clears a stale end time when going TBA",
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const setName = `TBA Roundtrip ${Date.now()}`;

    const { data: set } = await db
      .from("sets")
      .insert({
        festival_edition_id: editionId,
        name: setName,
        slug: `tba-roundtrip-${Date.now()}`,
        time_start: "2026-07-11T20:00:00.000Z",
        time_end: "2026-07-11T22:00:00.000Z",
        status: "confirmed",
        created_by: userId,
      })
      .select("id")
      .single();

    const basePayload = {
      id: set!.id,
      name: setName,
      description: null,
      stageName: null,
      artistSlugs: [],
    };

    // A date-only row on a DIFFERENT day downgrades the set to TBA at that
    // day's midnight, clearing the stale end time from the old real slot.
    const { error: tbaError } = await db.rpc("commit_schedule", {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [],
      p_sets_to_update: [
        {
          ...basePayload,
          timeStart: "2026-07-12T00:00:00.000Z",
          timeEnd: null,
          status: "tba",
        },
      ],
      p_set_ids_to_archive: [],
    });
    assertEquals(tbaError, null);

    const { data: afterTba } = await db
      .from("sets")
      .select("time_start, time_end, status")
      .eq("id", set!.id)
      .single();
    assertEquals(afterTba!.time_start, "2026-07-12T00:00:00+00:00");
    assertEquals(afterTba!.time_end, null);
    assertEquals(afterTba!.status, "tba");

    // A row with a real time always resets status to confirmed again.
    const { error: realTimeError } = await db.rpc("commit_schedule", {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [],
      p_sets_to_update: [
        {
          ...basePayload,
          timeStart: "2026-07-12T20:00:00.000Z",
          timeEnd: "2026-07-12T22:00:00.000Z",
          status: "confirmed",
        },
      ],
      p_set_ids_to_archive: [],
    });
    assertEquals(realTimeError, null);

    const { data: afterRealTime } = await db
      .from("sets")
      .select("time_start, time_end, status")
      .eq("id", set!.id)
      .single();
    assertEquals(afterRealTime!.time_start, "2026-07-12T20:00:00+00:00");
    assertEquals(afterRealTime!.time_end, "2026-07-12T22:00:00+00:00");
    assertEquals(afterRealTime!.status, "confirmed");

    // Cleanup
    await db.from("sets").delete().eq("id", set!.id);
  },
);

Deno.test(
  "commit_schedule: omitting time entirely preserves both the stored time and its status",
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const setName = `TBA Preserve On Omit ${Date.now()}`;

    const { data: set } = await db
      .from("sets")
      .insert({
        festival_edition_id: editionId,
        name: setName,
        slug: `tba-preserve-${Date.now()}`,
        time_start: "2026-07-11T00:00:00.000Z",
        time_end: null,
        status: "tba",
        created_by: userId,
      })
      .select("id")
      .single();

    // A row that supplies neither timeStart nor status (e.g. a CSV re-import
    // with no Date/Start Time columns) leaves the set's time untouched.
    const { error } = await db.rpc("commit_schedule", {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [],
      p_sets_to_update: [
        {
          id: set!.id,
          name: setName,
          description: "Updated description only",
          stageName: null,
          timeStart: null,
          timeEnd: null,
          status: "confirmed",
          artistSlugs: [],
        },
      ],
      p_set_ids_to_archive: [],
    });
    assertEquals(error, null);

    const { data: after } = await db
      .from("sets")
      .select("time_start, time_end, status, description")
      .eq("id", set!.id)
      .single();
    assertEquals(after!.time_start, "2026-07-11T00:00:00+00:00");
    assertEquals(after!.time_end, null);
    assertEquals(after!.status, "tba");
    assertEquals(after!.description, "Updated description only");

    // Cleanup
    await db.from("sets").delete().eq("id", set!.id);
  },
);
