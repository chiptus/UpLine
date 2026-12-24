import type { Tables } from "@/integrations/supabase/types";

export type Vote = Tables<"votes">;

export const groupVotesKeys = {
  all: ["groups"] as const,
  bySet: (setId: string) => [...groupVotesKeys.all, "votes", setId] as const,
  votes: (setId: string, groupId: string) =>
    [...groupVotesKeys.bySet(setId), groupId] as const,
};

export const userVotesKeys = {
  all: ["votes"] as const,
  user: (userId: string) => [...userVotesKeys.all, "user", userId] as const,
};
