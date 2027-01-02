import { assertEquals } from "jsr:@std/assert@1";
import { computeDiff } from "./computeDiff.ts";
import { makeArtist, makeStage } from "./fixtures.ts";

Deno.test("exact stage name match uses canonical DB name in payload", () => {
  const artist = makeArtist("Carl Cox");
  const stage = makeStage("stage-1", "Main Stage");
  const result = computeDiff(
    [{ artists: ["Carl Cox"], stage: "Main Stage" }],
    [stage],
    [],
    [artist],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.setsToCreate[0].stageName, "Main Stage");
});

Deno.test("stage name mismatch surfaced as conflict", () => {
  const artist = makeArtist("Carl Cox");
  const stage = makeStage("stage-1", "Main Stage");
  const result = computeDiff(
    [{ artists: ["Carl Cox"], stage: "Mainstage" }],
    [stage],
    [],
    [artist],
    "Europe/Lisbon",
  );
  assertEquals(result.conflicts.stageNameMismatches.length, 1);
  assertEquals(result.conflicts.stageNameMismatches[0].csvValue, "Mainstage");
  assertEquals(
    result.conflicts.stageNameMismatches[0].closestDbValue,
    "Main Stage",
  );
});

Deno.test("unknown stage creates new stage", () => {
  const artist = makeArtist("Carl Cox");
  const result = computeDiff(
    [{ artists: ["Carl Cox"], stage: "Secret Forest" }],
    [],
    [],
    [artist],
    "Europe/Lisbon",
  );
  assertEquals(result.cleanOperations.stagesToCreate.length, 1);
  assertEquals(result.cleanOperations.stagesToCreate[0].name, "Secret Forest");
});

Deno.test("same stage mismatch from multiple rows surfaced once", () => {
  const artist1 = makeArtist("Artist A");
  const artist2 = makeArtist("Artist B");
  const stage = makeStage("stage-1", "Main Stage");
  const result = computeDiff(
    [
      { artists: ["Artist A"], stage: "Mainstage" },
      { artists: ["Artist B"], stage: "Mainstage" },
    ],
    [stage],
    [],
    [artist1, artist2],
    "UTC",
  );
  assertEquals(result.conflicts.stageNameMismatches.length, 1);
});
