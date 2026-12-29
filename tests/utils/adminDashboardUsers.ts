import type { Database } from "../../src/integrations/supabase/types";
import { adminClient } from "./supabaseAdmin";

type AdminRole = Database["public"]["Enums"]["admin_role"];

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
  const userId = data.user.id;

  // The caller only cleans up once this returns, so undo a half-made user here.
  try {
    await adminClient
      .from("profiles")
      .update({ completed_onboarding: true })
      .eq("id", userId)
      .throwOnError();

    if (role) {
      await adminClient
        .from("admin_roles")
        .insert({ user_id: userId, role, created_by: userId })
        .throwOnError();
    }
  } catch (setupError) {
    await deleteUser(userId);
    throw setupError;
  }

  return userId;
}

/**
 * `admin_roles` has no foreign key to `auth.users`, so its rows are deleted
 * first; deleting the auth user cascades to the profile and votes.
 */
export async function deleteUser(userId: string) {
  await adminClient
    .from("admin_roles")
    .delete()
    .eq("user_id", userId)
    .throwOnError();
  const { error } = await adminClient.auth.admin.deleteUser(userId);
  if (error) throw new Error(`Failed to delete ${userId}: ${error.message}`);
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
