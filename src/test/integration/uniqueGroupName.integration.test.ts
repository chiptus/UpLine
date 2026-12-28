import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { registerCleanup, testSupabase } from "./harness";
import { signInAsTestUser } from "./fixtures/auth";

const LOCAL_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const MIGRATION_PATH = path.resolve(
  __dirname,
  "../../../supabase/migrations/20261228060000_unique_group_name_per_creator.sql",
);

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

  it("migrates existing duplicates by numbering the later ones", () => {
    const creator = crypto.randomUUID();

    // Rolled back, so the shared database keeps its index.
    const output = execFileSync(
      "psql",
      [
        LOCAL_DB_URL,
        "--quiet",
        "--tuples-only",
        "--no-align",
        "--set",
        "ON_ERROR_STOP=1",
        "--command",
        `BEGIN;
         DROP INDEX public.groups_creator_name_unique;
         INSERT INTO public.groups (name, slug, created_by, created_at, archived)
         VALUES
           ('Crew', '', '${creator}', '2026-01-01', false),
           (' crew ', '', '${creator}', '2026-01-02', false),
           ('Crew (2)', '', '${creator}', '2026-01-03', false),
           ('CREW', '', '${creator}', '2026-01-04', false),
           ('Crew', '', '${creator}', '2026-01-05', true);`,
        "--file",
        MIGRATION_PATH,
        "--command",
        `SELECT name FROM public.groups
         WHERE created_by = '${creator}' ORDER BY created_at;`,
        "--command",
        "ROLLBACK;",
      ],
      { encoding: "utf8", stdio: "pipe", timeout: 30_000 },
    );

    expect(output.trimEnd().split("\n")).toEqual([
      "Crew",
      "crew (3)",
      "Crew (2)",
      "CREW (4)",
      "Crew",
    ]);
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
