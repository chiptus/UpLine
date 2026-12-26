import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { groupsKeys } from "@/api/groups/types";
import type { InviteUsageResult } from "@/types/invites";

interface AcceptInviteParams {
  token: string;
  userId: string;
}

export interface AcceptInviteResult extends InviteUsageResult {
  alreadyMember: boolean;
}

/** The invite itself was refused, so submitting it again can only fail again. */
export class InviteRejectedError extends Error {}

async function acceptInvite({
  token,
  userId,
}: AcceptInviteParams): Promise<AcceptInviteResult> {
  const { data, error } = await supabase.rpc("use_invite_token", {
    token,
    user_id: userId,
  });

  if (error) {
    console.error("Error using invite:", error);
    throw new Error("Failed to join group");
  }

  const result = data?.[0];
  if (!result) {
    throw new Error("Failed to join group");
  }

  if (result.success) {
    return { ...result, alreadyMember: false };
  }

  // Already-in-group is the only failure where the RPC returns a group_id
  if (result.group_id) {
    return { ...result, alreadyMember: true };
  }

  throw new InviteRejectedError(inviteFailureMessage(result.message));
}

export function useAcceptInviteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: acceptInvite,
    onSuccess: (result) => {
      if (!result.alreadyMember) {
        queryClient.invalidateQueries({ queryKey: groupsKeys.all });
      }
    },
  });
}

export function inviteFailureMessage(reason: string): string {
  if (reason === "invite_already_used") {
    return "You've already used this invite link. Ask for a new invite to rejoin the group.";
  }
  if (reason === "invite_overused") {
    return "This invite link has reached its limit. Ask for a new invite to join the group.";
  }
  return reason;
}
