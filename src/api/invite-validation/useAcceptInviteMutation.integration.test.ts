import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAcceptInviteMutation } from "./useAcceptInviteMutation";
import { createQueryWrapper, testSupabase } from "@/test/integration/harness";
import { signInAsTestUser } from "@/test/integration/fixtures/auth";
import { createGroup, createInvite } from "@/test/integration/fixtures/groups";
import type { Database } from "@/integrations/supabase/types";
import { TEST_CONFIG } from "../../../tests/config/test-env";

describe("useAcceptInviteMutation", () => {
  it("refuses the same link after leaving, but accepts another one", async () => {
    const userId = await signInAsTestUser();
    const groupId = await createGroup(crypto.randomUUID());
    const firstLink = await createInvite(groupId);
    const secondLink = await createInvite(groupId);
    const accept = renderAccept();

    await accept(firstLink, userId);
    expect(await getMemberIds(groupId)).toEqual([userId]);

    await leaveGroup(groupId, userId);
    await expect(accept(firstLink, userId)).rejects.toThrow(
      /already used this invite/i,
    );
    expect(await getMemberIds(groupId)).toEqual([]);

    await accept(secondLink, userId);
    expect(await getMemberIds(groupId)).toEqual([userId]);
  });

  it("doesn't count a use when a current member reopens the link", async () => {
    const userId = await signInAsTestUser();
    const groupId = await createGroup(crypto.randomUUID());
    const link = await createInvite(groupId);
    const accept = renderAccept();

    await accept(link, userId);
    const result = await accept(link, userId);

    expect(result.alreadyMember).toBe(true);
    expect(await getUsedCount(link)).toBe(1);
  });

  it("answers for the user's own history once the link is used up", async () => {
    const userId = await signInAsTestUser();
    const groupId = await createGroup(crypto.randomUUID());
    const link = await createInvite(groupId, { maxUses: 1 });
    const accept = renderAccept();

    await accept(link, userId);
    const result = await accept(link, userId);
    expect(result.alreadyMember).toBe(true);

    await leaveGroup(groupId, userId);
    await expect(accept(link, userId)).rejects.toThrow(
      /already used this invite/i,
    );
    expect(await getUsedCount(link)).toBe(1);
  });

  it("lets only one of two simultaneous users take a single-use link", async () => {
    const first = await createSignedInClient();
    const second = await createSignedInClient();
    const groupId = await createGroup(crypto.randomUUID());
    const link = await createInvite(groupId, { maxUses: 1 });

    const responses = await Promise.all(
      [first, second].map(({ client, userId }) =>
        client.rpc("use_invite_token", { token: link, user_id: userId }),
      ),
    );

    expect(responses.map(({ data }) => data?.[0]?.success).sort()).toEqual([
      false,
      true,
    ]);
    expect(await getMemberIds(groupId)).toHaveLength(1);
    expect(await getUsedCount(link)).toBe(1);
  });

  it("won't redeem an invite on behalf of another user", async () => {
    await signInAsTestUser();
    const groupId = await createGroup(crypto.randomUUID());
    const link = await createInvite(groupId);

    const { error } = await supabase.rpc("use_invite_token", {
      token: link,
      user_id: crypto.randomUUID(),
    });

    expect(error?.code).toBe("42501");
    expect(await getMemberIds(groupId)).toEqual([]);
    expect(await getUsedCount(link)).toBe(0);
  });
});

function renderAccept() {
  const { result } = renderHook(() => useAcceptInviteMutation(), {
    wrapper: createQueryWrapper(),
  });

  return function accept(token: string, userId: string) {
    return act(() => result.current.mutateAsync({ token, userId }));
  };
}

/** Each user needs its own client, since the RPC only redeems for the caller. */
async function createSignedInClient() {
  const client = createClient<Database>(
    TEST_CONFIG.SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const userId = await signInAsTestUser(client);
  return { client, userId };
}

async function leaveGroup(groupId: string, userId: string): Promise<void> {
  const { error } = await testSupabase
    .from("group_members")
    .delete()
    .eq("group_id", groupId)
    .eq("user_id", userId);
  if (error) throw error;
}

async function getMemberIds(groupId: string): Promise<string[]> {
  const { data, error } = await testSupabase
    .from("group_members")
    .select("user_id")
    .eq("group_id", groupId);
  if (error) throw error;
  return data.map((member) => member.user_id);
}

async function getUsedCount(token: string): Promise<number> {
  const { data, error } = await testSupabase
    .from("group_invites")
    .select("used_count")
    .eq("invite_token", token)
    .single();
  if (error) throw error;
  return data.used_count;
}
