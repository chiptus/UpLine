-- Record who redeemed each invite link so the same person cannot re-enter
-- through the same link after leaving, and make redemption atomic so
-- concurrent redemptions cannot overshoot max_uses.

CREATE TABLE public.group_invite_redemptions (
  invite_id uuid NOT NULL REFERENCES public.group_invites(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (invite_id, user_id)
);

-- Only written by the SECURITY DEFINER use_invite_token(); no client policies.
ALTER TABLE public.group_invite_redemptions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.use_invite_token(token text, user_id uuid)
RETURNS TABLE(success boolean, message text, group_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  invite_record public.group_invites%ROWTYPE;
BEGIN
  -- SECURITY DEFINER bypasses RLS, so without this check anyone holding a link
  -- could add another user to the group and use up that user's redemption.
  IF auth.uid() IS DISTINCT FROM use_invite_token.user_id THEN
    RAISE EXCEPTION 'Cannot redeem an invite for another user'
      USING ERRCODE = '42501';
  END IF;

  -- Row lock serializes concurrent redemptions of the same invite so the
  -- max_uses check and the counter increment below cannot interleave.
  SELECT * INTO invite_record
  FROM public.group_invites gi
  WHERE gi.invite_token = token
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Invalid invite token', NULL::uuid;
    RETURN;
  END IF;

  IF NOT invite_record.is_active THEN
    RETURN QUERY SELECT false, 'invite_deactivated', NULL::uuid;
    RETURN;
  END IF;

  IF invite_record.expires_at IS NOT NULL AND invite_record.expires_at <= now() THEN
    RETURN QUERY SELECT false, 'invite_expired', NULL::uuid;
    RETURN;
  END IF;

  -- Checked before the max_uses gate: an existing member must always see
  -- "already a member" and never consume a use.
  IF EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = invite_record.group_id
      AND gm.user_id = use_invite_token.user_id
  ) THEN
    RETURN QUERY SELECT false, 'User already in group', invite_record.group_id;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.group_invite_redemptions r
    WHERE r.invite_id = invite_record.id
      AND r.user_id = use_invite_token.user_id
  ) THEN
    RETURN QUERY SELECT false, 'invite_already_used', NULL::uuid;
    RETURN;
  END IF;

  IF invite_record.max_uses IS NOT NULL AND invite_record.used_count >= invite_record.max_uses THEN
    RETURN QUERY SELECT false, 'invite_overused', NULL::uuid;
    RETURN;
  END IF;

  INSERT INTO public.group_members (group_id, user_id)
  VALUES (invite_record.group_id, use_invite_token.user_id);

  INSERT INTO public.group_invite_redemptions (invite_id, user_id)
  VALUES (invite_record.id, use_invite_token.user_id);

  UPDATE public.group_invites gi
  SET used_count = gi.used_count + 1
  WHERE gi.id = invite_record.id;

  RETURN QUERY SELECT true, 'Successfully joined group', invite_record.group_id;
END;
$function$;
