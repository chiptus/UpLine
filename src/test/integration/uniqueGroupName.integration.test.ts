import { describe, expect, it } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { registerCleanup, testSupabase } from "./harness";
import { signInAsTestUser } from "./fixtures/auth";

describe("group names (unique per creator)", () => {
  it("rejects the creator's own name, ignoring case and surrounding whitespace", async () => {
    const userId = await signInAsTestUser();
    const name = `Night Crew ${crypto.randomUUID()}`;
    await insertGroup(userId, name);

    await expect(
      insertGroup(userId, `\t ${name.toUpperCase()}\n`),
    ).rejects.toMatchObject({ code: "23505" });
  });

  it("rejects renaming a group to the name of another one", async () => {
    const userId = await signInAsTestUser();
    const name = `Night Crew ${crypto.randomUUID()}`;
    await insertGroup(userId, name);
    const otherId = await insertGroup(userId, `${name} other`);

    const { error } = await supabase
      .from("groups")
      .update({ name })
      .eq("id", otherId);

    expect(error).toMatchObject({ code: "23505" });
  });

  it("lets two creators use the same name", async () => {
    const name = `Night Crew ${crypto.randomUUID()}`;
    await insertGroup(await signInAsTestUser(), name);

    await expect(
      insertGroup(await signInAsTestUser(), name),
    ).resolves.toBeTruthy();
  });

  it("frees the name once the group is deleted (archived)", async () => {
    const userId = await signInAsTestUser();
    const name = `Night Crew ${crypto.randomUUID()}`;
    const id = await insertGroup(userId, name);
    const { error } = await supabase
      .from("groups")
      .update({ archived: true })
      .eq("id", id);
    expect(error).toBeNull();

    await expect(insertGroup(userId, name)).resolves.toBeTruthy();
  });
});

/** Inserts through the app's signed-in client, so RLS applies as it does in the app. */
async function insertGroup(createdBy: string, name: string) {
  const { data, error } = await supabase
    .from("groups")
    .insert({ name, slug: "", created_by: createdBy })
    .select("id")
    .single();
  if (error) throw error;

  registerCleanup(async () => {
    const { error: deleteError } = await testSupabase
      .from("groups")
      .delete()
      .eq("id", data.id);
    if (deleteError) throw deleteError;
  });

  return data.id;
}
