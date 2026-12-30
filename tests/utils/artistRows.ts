import { adminClient } from "./supabaseAdmin";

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
