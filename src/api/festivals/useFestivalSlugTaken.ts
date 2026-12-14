import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { festivalsKeys } from "./types";

interface FestivalSlugTakenParams {
  slug: string;
  /** Set when editing, so a festival doesn't collide with itself. */
  excludeFestivalId?: string | undefined;
}

export function festivalSlugTakenQuery(params: FestivalSlugTakenParams) {
  return queryOptions({
    queryKey: festivalsKeys.slugTaken(params),
    queryFn: ({ signal }) => fetchFestivalSlugTaken(params, signal),
  });
}

/** Festival slugs are globally unique. */
export function useFestivalSlugTakenQuery(
  params: FestivalSlugTakenParams,
  options: { enabled?: boolean } = {},
) {
  return useQuery({ ...festivalSlugTakenQuery(params), ...options });
}

async function fetchFestivalSlugTaken(
  params: FestivalSlugTakenParams,
  signal: AbortSignal,
): Promise<boolean> {
  let lookup = supabase
    .from("festivals")
    .select("id", { count: "exact", head: true })
    .eq("slug", params.slug);
  if (params.excludeFestivalId) {
    lookup = lookup.neq("id", params.excludeFestivalId);
  }
  const { count, error } = await lookup.abortSignal(signal);

  if (error) {
    console.error("Error checking festival slug:", error);
    throw new Error("Failed to check slug availability");
  }

  return (count ?? 0) > 0;
}
