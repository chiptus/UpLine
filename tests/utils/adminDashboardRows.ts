import type { Database } from "../../src/integrations/supabase/types";
import { adminClient } from "./supabaseAdmin";

type AdminRole = Database["public"]["Enums"]["admin_role"];

export type TestEdition = Awaited<ReturnType<typeof insertEdition>>;
export type TestSet = { id: string; name: string };

/**
 * Creates an onboarded user, with an admin role when one is given, so OTP
 * sign-in lands straight in the app without the onboarding dialog.
 */
export async function insertUser(
  email: string,
  role: AdminRole | null,
): Promise<string> {
  const username = email.split("@")[0];
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error) throw new Error(`Failed to create ${email}: ${error.message}`);

  await adminClient
    .from("profiles")
    .update({ completed_onboarding: true })
    .eq("id", data.user.id)
    .throwOnError();

  if (role) {
    await adminClient
      .from("admin_roles")
      .insert({ user_id: data.user.id, role, created_by: data.user.id })
      .throwOnError();
  }

  return data.user.id;
}

/** Deleting the auth user cascades to its profile, roles and votes. */
export async function deleteUser(userId: string) {
  const { error } = await adminClient.auth.admin.deleteUser(userId);
  if (error) throw new Error(`Failed to delete ${userId}: ${error.message}`);
}

export async function insertArtist(name: string, ownerId: string) {
  const { data } = await adminClient
    .from("artists")
    .insert({ name, slug: "", added_by: ownerId })
    .select("id, name")
    .single()
    .throwOnError();
  return data;
}

export async function deleteArtist(id: string) {
  await adminClient.from("artists").delete().eq("id", id).throwOnError();
}

/** Removes every artist with this name, archived or not. */
export async function deleteArtistsNamed(name: string) {
  await adminClient.from("artists").delete().eq("name", name).throwOnError();
}

/**
 * A published festival with one edition, two stages and one artist, in UTC so
 * expected times don't depend on the machine's zone. The edition is fully
 * revealed and live, so signed-out visitors see every set's stage and time.
 */
export async function insertEdition(suffix: string, ownerId: string) {
  const festivalSlug = `e2e-admin-${suffix}`;
  const { data: festival } = await adminClient
    .from("festivals")
    .insert({
      name: `E2E Admin Festival ${suffix}`,
      slug: festivalSlug,
      published: true,
      timezone: "UTC",
    })
    .select("id")
    .single()
    .throwOnError();

  const { data: edition } = await adminClient
    .from("festival_editions")
    .insert({
      festival_id: festival.id,
      name: `E2E Admin Edition ${suffix}`,
      slug: "2025",
      year: 2025,
      published: true,
      schedule_reveal_level: "full",
      phase_override: "live",
    })
    .select("id")
    .single()
    .throwOnError();

  const { data: stages } = await adminClient
    .from("stages")
    .insert(
      ["North", "South"].map((side) => ({
        name: `${side} Stage ${suffix}`,
        slug: `${side.toLowerCase()}-stage`,
        festival_edition_id: edition.id,
      })),
    )
    .select("id, name")
    .throwOnError();

  const artist = await insertArtist(`E2E Lineup Artist ${suffix}`, ownerId);

  return {
    festivalId: festival.id,
    editionId: edition.id,
    ownerId,
    adminSetsPath: `/admin/festivals/${festivalSlug}/editions/2025/sets`,
    publicSetsPath: `/festivals/${festivalSlug}/editions/2025/sets`,
    stages: {
      north: stageNamed(stages, "North"),
      south: stageNamed(stages, "South"),
    },
    artist,
  };
}

/** Looks up the seeded, onboarded user that owns fixture rows. */
export async function seededOwnerId(email: string): Promise<string> {
  const { data } = await adminClient
    .from("profiles")
    .select("id")
    .eq("email", email)
    .single()
    .throwOnError();
  return data.id;
}

function stageNamed(stages: { id: string; name: string }[], side: string) {
  const stage = stages.find(({ name }) => name.startsWith(side));
  if (!stage) throw new Error(`Fixture stage ${side} was not created`);
  return stage;
}

/** Sets have no cascade from their stage, so they go first. */
export async function deleteEdition(edition: TestEdition) {
  await adminClient
    .from("sets")
    .delete()
    .eq("festival_edition_id", edition.editionId)
    .throwOnError();
  await adminClient
    .from("stages")
    .delete()
    .eq("festival_edition_id", edition.editionId)
    .throwOnError();
  await adminClient
    .from("artists")
    .delete()
    .eq("id", edition.artist.id)
    .throwOnError();
  await adminClient
    .from("festivals")
    .delete()
    .eq("id", edition.festivalId)
    .throwOnError();
}

/** A music set by the edition's artist; pass null times for an untimed set. */
export async function insertSet(
  edition: TestEdition,
  {
    name,
    stageId,
    start,
    end,
  }: {
    name: string;
    stageId: string;
    start: string | null;
    end: string | null;
  },
): Promise<TestSet> {
  const { data: set } = await adminClient
    .from("sets")
    .insert({
      name,
      slug: "",
      set_type: "music",
      festival_edition_id: edition.editionId,
      stage_id: stageId,
      time_start: start,
      time_end: end,
      created_by: edition.ownerId,
    })
    .select("id, name")
    .single()
    .throwOnError();

  await adminClient
    .from("set_artists")
    .insert({ set_id: set.id, artist_id: edition.artist.id })
    .throwOnError();

  return set;
}
