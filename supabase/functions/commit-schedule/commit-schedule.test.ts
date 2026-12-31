// commit_schedule: creating, updating and archiving sets.
// How to run these: see testHelpers.ts.

import { assertEquals, assertExists } from "jsr:@std/assert@1";
import {
  adminClient,
  callCommitSchedule,
  getTestEditionId,
  getTestUserId,
  getWatermark,
} from "./testHelpers.ts";

Deno.test("commit_schedule: creates new artist and set", async () => {
  const db = adminClient();
  const editionId = await getTestEditionId(db);
  const userId = await getTestUserId(db);
  const slug = `test-artist-${Date.now()}`;
  const setName = `Test Artist Set ${slug}`;

  const { data, error } = await callCommitSchedule(db, {
    p_festival_edition_id: editionId,
    p_user_id: userId,
    p_watermark: await getWatermark(db, editionId),
    p_artists_to_create: [{ name: "Test Artist", slug }],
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

  assertEquals(error, null);
  assertExists(data, "commit_schedule returned no data");
  assertEquals(data.setsCreated, 1);
  assertEquals(data.setsUpdated, 0);

  // Cleanup
  await db
    .from("sets")
    .delete()
    .eq("festival_edition_id", editionId)
    .eq("name", setName);
  await db.from("artists").delete().eq("slug", slug);
});

Deno.test(
  "commit_schedule: updates existing set without creating duplicate",
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const slug = `test-update-artist-${Date.now()}`;

    // Create artist and set
    await db
      .from("artists")
      .insert({ name: "Update Test", slug, added_by: userId });
    const { data: artist } = await db
      .from("artists")
      .select("id")
      .eq("slug", slug)
      .single();
    const { data: set } = await db
      .from("sets")
      .insert({
        festival_edition_id: editionId,
        name: "Old Name",
        slug: "old-name",
        created_by: userId,
      })
      .select("id")
      .single();
    await db
      .from("set_artists")
      .insert({ set_id: set!.id, artist_id: artist!.id });

    const { data, error } = await callCommitSchedule(db, {
      p_festival_edition_id: editionId,
      p_user_id: userId,
      p_watermark: await getWatermark(db, editionId),
      p_artists_to_create: [],
      p_stages_to_create: [],
      p_sets_to_create: [],
      p_sets_to_update: [
        {
          id: set!.id,
          name: "New Name",
          description: "Updated",
          stageName: null,
          timeStart: null,
          timeEnd: null,
          artistSlugs: [slug],
        },
      ],
      p_set_ids_to_archive: [],
    });

    assertEquals(error, null);
    assertExists(data, "commit_schedule returned no data");
    assertEquals(data.setsUpdated, 1);

    const { data: updated } = await db
      .from("sets")
      .select("name, description")
      .eq("id", set!.id)
      .single();
    assertEquals(updated!.name, "New Name");
    assertEquals(updated!.description, "Updated");

    // Cleanup
    await db.from("sets").delete().eq("id", set!.id);
    await db.from("artists").delete().eq("slug", slug);
  },
);

Deno.test("commit_schedule: archives orphaned sets", async () => {
  const db = adminClient();
  const editionId = await getTestEditionId(db);
  const userId = await getTestUserId(db);

  const { data: set } = await db
    .from("sets")
    .insert({
      festival_edition_id: editionId,
      name: "Orphan Set",
      slug: "orphan-set",
      created_by: userId,
    })
    .select("id")
    .single();

  const { data, error } = await callCommitSchedule(db, {
    p_festival_edition_id: editionId,
    p_user_id: userId,
    p_watermark: await getWatermark(db, editionId),
    p_artists_to_create: [],
    p_stages_to_create: [],
    p_sets_to_create: [],
    p_sets_to_update: [],
    p_set_ids_to_archive: [set!.id],
  });

  assertEquals(error, null);
  assertExists(data, "commit_schedule returned no data");
  assertEquals(data.setsArchived, 1);

  const { data: archived } = await db
    .from("sets")
    .select("archived")
    .eq("id", set!.id)
    .single();
  assertEquals(archived!.archived, true);

  // Cleanup
  await db.from("sets").delete().eq("id", set!.id);
});

Deno.test(
  "commit_schedule: two sets with the same name get distinct slugs",
  async () => {
    const db = adminClient();
    const editionId = await getTestEditionId(db);
    const userId = await getTestUserId(db);
    const setName = `Dup Name Set ${Date.now()}`;
    const artistSlug = `test-dup-set-artist-${Date.now()}`;

    await db
      .from("artists")
      .insert({ name: "Dup Set Artist", slug: artistSlug, added_by: userId });

    const { data, error } = await callCommitSchedule(db, {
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
          artistSlugs: [artistSlug],
        },
        {
          name: setName,
          description: null,
          stageName: null,
          timeStart: null,
          timeEnd: null,
          artistSlugs: [artistSlug],
        },
      ],
      p_sets_to_update: [],
      p_set_ids_to_archive: [],
    });

    assertEquals(error, null);
    assertExists(data, "commit_schedule returned no data");
    assertEquals(data.setsCreated, 2);

    const { data: sets } = await db
      .from("sets")
      .select("id, slug")
      .eq("festival_edition_id", editionId)
      .eq("name", setName);

    assertEquals(sets?.length, 2);
    assertExists(sets![0].slug);
    assertExists(sets![1].slug);
    assertEquals(sets![0].slug === sets![1].slug, false);

    // Cleanup
    await db
      .from("sets")
      .delete()
      .eq("festival_edition_id", editionId)
      .eq("name", setName);
    await db.from("artists").delete().eq("slug", artistSlug);
  },
);
