import { assertEquals } from "jsr:@std/assert@1";
import { computeDiff } from "./computeDiff.ts";
import { makeArtist, makeSet, makeStage } from "./fixtures.ts";

Deno.test("set name falls back to b2b join when not provided", () => {
  const artist1 = makeArtist("Carl Cox");
  const artist2 = makeArtist("Peggy Gou");
  const result = computeDiff(
    [{ artists: ["Carl Cox", "Peggy Gou"] }],
    [],
    [],
    [artist1, artist2],
    "UTC",
  );
  assertEquals(
    result.cleanOperations.setsToCreate[0].name,
    "Carl Cox b2b Peggy Gou",
  );
});

Deno.test("explicit set name takes precedence over b2b fallback", () => {
  const artist = makeArtist("Carl Cox");
  const result = computeDiff(
    [{ artists: ["Carl Cox"], setName: "Carl Cox Live" }],
    [],
    [],
    [artist],
    "UTC",
  );
  assertEquals(result.cleanOperations.setsToCreate[0].name, "Carl Cox Live");
});

Deno.test(
  "row setType lands in the payload; absent setType becomes null",
  () => {
    const result = computeDiff(
      [{ artists: ["Carl Cox"], setType: "music" }, { artists: ["Peggy Gou"] }],
      [],
      [],
      [makeArtist("Carl Cox"), makeArtist("Peggy Gou")],
      "UTC",
    );
    assertEquals(result.cleanOperations.setsToCreate[0].setType, "music");
    assertEquals(result.cleanOperations.setsToCreate[1].setType, null);
  },
);

Deno.test("update payload carries the matched set's stored values", () => {
  const artist = makeArtist("Carl Cox");
  const set = { ...makeSet("set-1", "Carl Cox", [artist]), set_type: "music" };
  const result = computeDiff(
    [{ artists: ["Carl Cox"], setType: "workshop" }],
    [],
    [set],
    [artist],
    "UTC",
  );
  assertEquals(
    result.cleanOperations.setsToUpdate[0].previous.setType,
    "music",
  );
  assertEquals(result.cleanOperations.setsToUpdate[0].setType, "workshop");
});

Deno.test(
  "update payload carries the matched set's stored stage, times and description",
  () => {
    const artist = makeArtist("Carl Cox");
    const stage = makeStage("stage-main", "Main");
    const set = {
      ...makeSet(
        "set-1",
        "Carl Cox",
        [artist],
        stage.id,
        "2026-07-01T20:00:00Z",
      ),
      time_end: "2026-07-01T21:00:00Z",
      description: "old blurb",
    };
    const result = computeDiff(
      [{ artists: ["Carl Cox"], stage: "Main", description: "new blurb" }],
      [stage],
      [set],
      [artist],
      "UTC",
    );
    assertEquals(result.cleanOperations.setsToUpdate[0].previous, {
      name: "Carl Cox",
      setType: null,
      description: "old blurb",
      stageName: "Main",
      timeStart: "2026-07-01T20:00:00Z",
      timeEnd: "2026-07-01T21:00:00Z",
      status: "confirmed",
    });
  },
);
