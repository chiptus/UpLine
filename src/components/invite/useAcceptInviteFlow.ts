import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/hooks/use-toast";
import { useInviteValidationQuery } from "@/api/invite-validation/useInviteValidationQuery";
import { useAcceptInviteMutation } from "@/api/invite-validation/useAcceptInviteMutation";

export function useAcceptInviteFlow(
  inviteToken: string,
  userId: string | undefined,
  redirect: string | undefined,
) {
  const navigate = useNavigate();
  const { toast } = useToast();

  const inviteQuery = useInviteValidationQuery(inviteToken);
  const acceptMutation = useAcceptInviteMutation();
  const { mutate: acceptInvite } = acceptMutation;
  const attemptedRef = useRef<string | null>(null);
  // An exhausted link still goes to the server: members and past redeemers
  // get their own answer there, and it refuses anyone new.
  const isRedeemable =
    inviteQuery.data?.is_valid === true ||
    inviteQuery.data?.reason === "invite_overused";

  const runAccept = useCallback(
    (currentUserId: string) => {
      attemptedRef.current = attemptKey(currentUserId, inviteToken);
      const groupName = inviteQuery.data?.group_name;
      acceptInvite(
        { token: inviteToken, userId: currentUserId },
        {
          onSuccess: (result) => {
            toast({
              title: result.alreadyMember ? "Already a member" : "Success",
              description: result.alreadyMember
                ? `You're already a member of ${groupName || "the group"}.`
                : `Welcome to ${groupName || "the group"}!`,
            });
            navigate({ to: redirect || "/", replace: true });
          },
          onError: (error) => {
            // Keep the attempt marker: clearing it re-arms the auto-submit
            // effect and loops on terminal rejections. Retry goes via runAccept.
            console.error("Failed to accept invite", error);
          },
        },
      );
    },
    [inviteToken, acceptInvite, navigate, redirect, toast, inviteQuery.data],
  );

  useEffect(() => {
    if (
      !userId ||
      !isRedeemable ||
      attemptedRef.current === attemptKey(userId, inviteToken)
    ) {
      return;
    }
    runAccept(userId);
  }, [userId, inviteToken, isRedeemable, runAccept]);

  return { inviteQuery, acceptMutation, runAccept, isRedeemable };
}

function attemptKey(userId: string, inviteToken: string) {
  return `${userId}:${inviteToken}`;
}
