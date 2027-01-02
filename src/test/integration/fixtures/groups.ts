import { registerCleanup, testSupabase } from "../harness";
import { SEEDED_USER_ID } from "./constants";

/** Disposable group, created by `createdBy`. Self-cleans (cascades to its members). */
export async function createGroup(
  createdBy: string,
  { name }: { name?: string } = {},
): Promise<string> {
  const suffix = crypto.randomUUID();

  const { data: group, error } = await testSupabase
    .from("groups")
    .insert({
      name: name ?? `Scratch Group ${suffix}`,
      slug: `scratch-group-${suffix}`,
      created_by: createdBy,
    })
    .select("id")
    .single();
  if (error) throw error;

  registerCleanup(async () => {
    const { error: deleteError } = await testSupabase
      .from("groups")
      .delete()
      .eq("id", group.id);
    if (deleteError) throw deleteError;
  });

  return group.id;
}

/** Adds `userId` as a member of `groupId`. Self-cleans. */
export async function addGroupMember(
  groupId: string,
  userId: string,
): Promise<void> {
  const { error } = await testSupabase
    .from("group_members")
    .insert({ group_id: groupId, user_id: userId });
  if (error) throw error;

  registerCleanup(async () => {
    const { error: deleteError } = await testSupabase
      .from("group_members")
      .delete()
      .eq("group_id", groupId)
      .eq("user_id", userId);
    if (deleteError) throw deleteError;
  });
}

/** Creates an invite link for `groupId` and returns its token. Cleaned up with its group. */
export async function createInvite(
  groupId: string,
  { maxUses = null }: { maxUses?: number | null } = {},
): Promise<string> {
  const token = `scratch-invite-${crypto.randomUUID()}`;

  const { error } = await testSupabase.from("group_invites").insert({
    group_id: groupId,
    invite_token: token,
    created_by: SEEDED_USER_ID,
    max_uses: maxUses,
  });
  if (error) throw error;

  return token;
}
