import { assertEquals } from "jsr:@std/assert@1";
import { computeDiff } from "./computeDiff.ts";
import { makeArtist, makeSet } from "./fixtures.ts";

Deno.test("new artist in CSV creates artist", () => {
  const result = computeDiff(
    [{ artists: ["New DJ"] }],
    [],
    [],
    [],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.artistsToCreate.length, 1);
  assertEquals(result.cleanOperations.artistsToCreate[0].name, "New DJ");
  assertEquals(result.cleanOperations.artistsToCreate[0].slug, "new-dj");
  assertEquals(result.summary.newArtists, 1);
});

Deno.test("existing artist is not duplicated", () => {
  const artist = makeArtist("Carl Cox");
  const result = computeDiff(
    [{ artists: ["Carl Cox"] }],
    [],
    [],
    [artist],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.artistsToCreate.length, 0);
  assertEquals(result.summary.newArtists, 0);
});

Deno.test("same new artist in multiple rows is created once", () => {
  const result = computeDiff(
    [{ artists: ["New DJ"] }, { artists: ["New DJ"] }],
    [],
    [],
    [],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.artistsToCreate.length, 1);
});

Deno.test("CSV row with no DB match creates new set", () => {
  const result = computeDiff(
    [{ artists: ["Carl Cox"] }],
    [],
    [],
    [makeArtist("Carl Cox")],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.setsToCreate.length, 1);
  assertEquals(result.cleanOperations.setsToUpdate.length, 0);
  assertEquals(result.summary.setsToCreate, 1);
});

Deno.test("CSV row matching existing set produces update", () => {
  const artist = makeArtist("Carl Cox");
  const set = makeSet("set-1", "Carl Cox", [artist]);
  const result = computeDiff(
    [{ artists: ["Carl Cox"] }],
    [],
    [set],
    [artist],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.setsToUpdate.length, 1);
  assertEquals(result.cleanOperations.setsToUpdate[0].id, "set-1");
  assertEquals(result.cleanOperations.setsToCreate.length, 0);
  assertEquals(result.summary.setsMatched, 1);
});

Deno.test("set in DB but absent from CSV is orphaned", () => {
  const artist = makeArtist("DJ Tennis");
  const set = makeSet("set-2", "DJ Tennis", [artist]);
  const result = computeDiff([], [], [set], [artist], "Europe/Lisbon");
  assertEquals(result.conflicts.orphanedSets.length, 1);
  assertEquals(result.conflicts.orphanedSets[0].id, "set-2");
  assertEquals(result.summary.setsOrphaned, 1);
});

Deno.test("B2B set matched by combined artist key", () => {
  const cox = makeArtist("Carl Cox");
  const gou = makeArtist("Peggy Gou");
  const set = makeSet("set-b2b", "Carl Cox b2b Peggy Gou", [cox, gou]);
  const result = computeDiff(
    [{ artists: ["Carl Cox", "Peggy Gou"] }],
    [],
    [set],
    [cox, gou],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.setsToUpdate.length, 1);
  assertEquals(result.cleanOperations.setsToUpdate[0].id, "set-b2b");
});

Deno.test("B2B artist order in CSV does not affect match", () => {
  const cox = makeArtist("Carl Cox");
  const gou = makeArtist("Peggy Gou");
  const set = makeSet("set-b2b", "Carl Cox b2b Peggy Gou", [cox, gou]);
  const result = computeDiff(
    [{ artists: ["Peggy Gou", "Carl Cox"] }],
    [],
    [set],
    [cox, gou],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.setsToUpdate.length, 1);
});
