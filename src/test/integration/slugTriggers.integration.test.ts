import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { groupBySlugQuery } from "@/api/groups/useGroupBySlug";
import { supabase } from "@/integrations/supabase/client";
import { registerCleanup, testSupabase } from "./harness";
import { signInAsTestUser } from "./fixtures/auth";
import { createArtist } from "./fixtures/artists";
import { createFestival } from "./fixtures/festivals";
import { addGroupMember } from "./fixtures/groups";
import { createScratchFestivalEdition } from "./fixtures/scratchPool";

describe("slug dedupe triggers", () => {
  describe("groups (globally unique)", () => {
    it("derives a slug from the name and dedupes a collision", async () => {
      const userId = await signInAsTestUser();
      const name = `Slug Group ${crypto.randomUUID()}`;

      const first = await insertGroup(userId, name);
      // Same slug, but a creator can't repeat a name.
      const second = await insertGroup(userId, name.replace(" ", "-"));

      expect(first).toMatch(/^slug-group-[0-9a-f-]+$/);
      expect(second).toBe(`${first}-2`);
    });

    it("dedupes against another creator's group that RLS hides", async () => {
      const userA = await signInAsTestUser();
      const name = `Slug Group ${crypto.randomUUID()}`;
      const groupA = await insertGroupAsSignedInUser(userA, name);

      const userB = await signInAsTestUser();
      const groupB = await insertGroupAsSignedInUser(userB, name);

      expect(groupB.slug).toBe(`${groupA.slug}-2`);

      // The ambiguous case is a viewer who can see both groups.
      await addGroupMember(groupA.id, userB);
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      for (const group of [groupA, groupB]) {
        await expect(
          queryClient.fetchQuery(groupBySlugQuery(group.slug, userB)),
        ).resolves.toMatchObject({ id: group.id });
      }
    });

    it("keeps an explicit slug", async () => {
      const userId = await signInAsTestUser();
      const slug = `custom-${crypto.randomUUID()}`;

      expect(await insertGroup(userId, "Whatever", slug)).toBe(slug);
    });

    it("serializes concurrent inserts whose bases overlap after suffixing", async () => {
      const userId = await signInAsTestUser();
      const id = crypto.randomUUID();
      await insertGroup(userId, `Crew ${id}`);

      // `crew-<id>` is taken, so the first resolves to `crew-<id>-2`; the
      // second's own base is already `crew-<id>-2`.
      const slugs = await Promise.all([
        insertGroup(userId, `Crew-${id}`),
        insertGroup(userId, `Crew ${id} 2`),
      ]);

      expect(new Set(slugs).size).toBe(2);
    });

    it("never fails a derived insert that races an explicit one for the same slug", async () => {
      const userId = await signInAsTestUser();
      const id = crypto.randomUUID();

      // The explicit insert may lose the race and conflict; the derived one
      // must always get a slug (suffixed if the explicit one landed first).
      const [, derived] = await Promise.allSettled([
        insertGroup(userId, "Explicit", `crew-${id}`),
        insertGroup(userId, `Crew ${id}`),
      ]);

      expect(derived.status).toBe("fulfilled");
    });

    it("rejects an explicit slug that is already taken instead of renaming it", async () => {
      const userId = await signInAsTestUser();
      const slug = `custom-${crypto.randomUUID()}`;
      await insertGroup(userId, "First", slug);

      await expect(insertGroup(userId, "Second", slug)).rejects.toMatchObject({
        code: "23505",
      });
    });

    it("gives a non-Latin name a non-empty slug", async () => {
      const userId = await signInAsTestUser();

      const slug = await insertGroup(userId, "כנסיית השכל");

      expect(slug).toMatch(/^n-[0-9a-f]{8}/);
    });
  });

  describe("stages (scoped per edition)", () => {
    it("derives a slug from the name and dedupes a collision", async () => {
      const editionId = await createScratchFestivalEdition();

      // Stage names are unique per edition, so collide on the slug via a
      // differently-punctuated name.
      const first = await insertStage(editionId, "Main Stage");
      const second = await insertStage(editionId, "Main-Stage");
      const otherEdition = await insertStage(
        await createScratchFestivalEdition(),
        "Main Stage",
      );

      expect(first).toBe("main-stage");
      expect(second).toBe("main-stage-2");
      expect(otherEdition).toBe("main-stage");
    });

    it("keeps an explicit slug", async () => {
      const editionId = await createScratchFestivalEdition();

      expect(await insertStage(editionId, "Main Stage", "the-big-one")).toBe(
        "the-big-one",
      );
    });
  });

  describe("artists (UPDATE backstop)", () => {
    it("derives a slug when an UPDATE blanks it", async () => {
      const name = `Backstop Artist ${crypto.randomUUID()}`;
      const id = await createArtist({ name });

      await updateArtistSlug(id, "");

      expect(await readArtistSlug(id)).toMatch(/^backstop-artist-/);
    });

    it("keeps an explicit slug and does not re-derive it on rename", async () => {
      const id = await createArtist();
      const slug = `custom-${crypto.randomUUID()}`;
      await updateArtistSlug(id, slug);

      const { error } = await testSupabase
        .from("artists")
        .update({ name: `Renamed ${crypto.randomUUID()}` })
        .eq("id", id);
      expect(error).toBeNull();

      expect(await readArtistSlug(id)).toBe(slug);
    });

    it("rejects an explicit slug that another artist holds instead of renaming it", async () => {
      const takenSlug = `taken-${crypto.randomUUID()}`;
      const otherId = await createArtist();
      await updateArtistSlug(otherId, takenSlug);
      const id = await createArtist();

      await expect(updateArtistSlug(id, takenSlug)).rejects.toMatchObject({
        code: "23505",
      });
    });
  });

  describe("festivals (globally unique)", () => {
    it("derives a slug from the name and dedupes a collision", async () => {
      const name = `Slug Festival ${crypto.randomUUID()}`;

      const first = await createFestival({ name, slug: "" });
      const second = await createFestival({ name, slug: "" });

      expect(first.slug).toMatch(/^slug-festival-[0-9a-f-]+$/);
      expect(second.slug).toBe(`${first.slug}-2`);
    });

    it("keeps an explicit slug", async () => {
      const slug = `custom-${crypto.randomUUID()}`;

      const festival = await createFestival({ slug });

      expect(festival.slug).toBe(slug);
    });
  });

  describe("festival editions (scoped per festival)", () => {
    it("derives a slug from the name and dedupes a collision", async () => {
      const festival = await createFestival();

      const first = await insertEdition(festival.id, "Edition One");
      const second = await insertEdition(festival.id, "Edition One");
      const otherFestival = await insertEdition(
        (await createFestival()).id,
        "Edition One",
      );

      expect(first).toBe("edition-one");
      expect(second).toBe("edition-one-2");
      expect(otherFestival).toBe("edition-one");
    });

    it("keeps an explicit slug", async () => {
      const festival = await createFestival();

      expect(await insertEdition(festival.id, "Edition One", "2099")).toBe(
        "2099",
      );
    });
  });
});

async function insertGroup(createdBy: string, name: string, slug = "") {
  const { data, error } = await testSupabase
    .from("groups")
    .insert({ name, slug, created_by: createdBy })
    .select("id, slug")
    .single();
  if (error) throw error;

  registerGroupCleanup(data.id);
  return data.slug;
}

/** Inserts through the app's signed-in client, so the trigger runs under the inserting user's RLS. */
async function insertGroupAsSignedInUser(createdBy: string, name: string) {
  const { data, error } = await supabase
    .from("groups")
    .insert({ name, slug: "", created_by: createdBy })
    .select("id, slug")
    .single();
  if (error) throw error;

  registerGroupCleanup(data.id);
  return data;
}

function registerGroupCleanup(groupId: string) {
  registerCleanup(async () => {
    const { error } = await testSupabase
      .from("groups")
      .delete()
      .eq("id", groupId);
    if (error) throw error;
  });
}

async function insertStage(editionId: string, name: string, slug = "") {
  const { data, error } = await testSupabase
    .from("stages")
    .insert({ name, slug, festival_edition_id: editionId })
    .select("id, slug")
    .single();
  if (error) throw error;

  registerCleanup(async () => {
    const { error: deleteError } = await testSupabase
      .from("stages")
      .delete()
      .eq("id", data.id);
    if (deleteError) throw deleteError;
  });

  return data.slug;
}

async function insertEdition(festivalId: string, name: string, slug = "") {
  const { data, error } = await testSupabase
    .from("festival_editions")
    .insert({ festival_id: festivalId, name, slug, year: 2099 })
    .select("id, slug")
    .single();
  if (error) throw error;

  registerCleanup(async () => {
    const { error: deleteError } = await testSupabase
      .from("festival_editions")
      .delete()
      .eq("id", data.id);
    if (deleteError) throw deleteError;
  });

  return data.slug;
}

async function updateArtistSlug(id: string, slug: string) {
  const { error } = await testSupabase
    .from("artists")
    .update({ slug })
    .eq("id", id);
  if (error) throw error;
}

async function readArtistSlug(id: string) {
  const { data, error } = await testSupabase
    .from("artists")
    .select("slug")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data.slug;
}
