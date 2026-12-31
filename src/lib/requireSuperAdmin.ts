import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { userPermissionsQuery } from "@/api/auth/useUserPermissions";
import { supabase } from "@/integrations/supabase/client";

/**
 * Route guard for super-admin pages: redirects before the page loads its
 * data. Reads the session itself because the router's `user` context is
 * never filled in. Others are sent to the artists page, where the admin
 * layout sends non-admins on to `/`.
 */
export async function requireSuperAdmin(queryClient: QueryClient) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw redirect({ to: "/" });

  const isSuperAdmin = await queryClient.ensureQueryData(
    userPermissionsQuery(session.user.id, "is_super_admin"),
  );
  if (!isSuperAdmin) throw redirect({ to: "/admin/artists" });
}
