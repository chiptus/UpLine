import { useSuspenseQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { useActiveScope } from "@/contexts/ActiveScopeContext";
import { myGroupsQuery } from "@/api/groups/useMyGroups";
import { useGroupVotesQuery } from "@/api/voting/useGroupVotes";
import { Users } from "lucide-react";
import { VOTE_CONFIG, VOTES_TYPES, getVoteConfig } from "@/lib/votes/config";
import { tallyVotes } from "@/lib/votes/score";
import { cn } from "@/lib/utils";

interface SetGroupVotingProps {
  setId: string;
}

export function SetGroupVoting({ setId: artistId }: SetGroupVotingProps) {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return <SetGroupVotingContent artistId={artistId} userId={user.id} />;
}

function SetGroupVotingContent({
  artistId,
  userId,
}: {
  artistId: string;
  userId: string;
}) {
  const { data: groups } = useSuspenseQuery(myGroupsQuery(userId));
  const { current } = useActiveScope();
  const activeGroupId = current.kind === "group" ? current.groupId : undefined;

  // Use React Query to fetch group votes
  const { data: groupVotes = [], isLoading: loading } = useGroupVotesQuery(
    artistId,
    activeGroupId ?? "",
  );

  // Don't show if user has no groups or no active group
  if (groups.length === 0 || !activeGroupId) {
    return null;
  }

  const { counts } = tallyVotes(groupVotes);

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  return (
    <Card
      className="bg-surface-raised backdrop-blur-md border"
      role="region"
      aria-label="Group Voting"
    >
      <CardHeader>
        <CardTitle className="text-foreground flex items-center gap-2">
          <Users className="h-5 w-5" />
          Group Voting
        </CardTitle>
        {activeGroup && (
          <p className="text-muted-foreground text-sm">
            How {activeGroup.name} voted on this artist
          </p>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-4 text-muted-foreground">
            Loading votes...
          </div>
        ) : groupVotes.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            No one in this group has voted on this artist yet.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Vote Summary */}
            <div className="grid grid-cols-3 gap-4">
              {VOTES_TYPES.map((voteTypeKey) => {
                const config = VOTE_CONFIG[voteTypeKey];
                const IconComponent = config.icon;
                return (
                  <div className="flex flex-col items-center" key={voteTypeKey}>
                    <div
                      className={cn(
                        "flex items-center justify-center flex-col rounded-md size-24",
                        config.bgColor,
                        config.textColor,
                      )}
                    >
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <IconComponent
                          className={`h-4 w-4 ${config.iconColor}`}
                        />
                        <span className="font-semibold">
                          {counts[voteTypeKey]}
                        </span>
                      </div>
                      <p className={`text-sm`}>{config.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Individual Votes */}
            <div className="space-y-2">
              <h4 className="text-foreground font-medium text-sm mb-2">
                Individual Votes:
              </h4>
              <ul aria-label="Individual votes" className="space-y-2">
                {groupVotes.map((vote) => {
                  const configKey = getVoteConfig(vote.vote_type);
                  const config = configKey ? VOTE_CONFIG[configKey] : null;
                  return (
                    <li
                      key={vote.user_id}
                      className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface"
                    >
                      <span className="text-muted-foreground">
                        {vote.username || "Unknown User"}
                      </span>
                      <Badge
                        className={`${config?.bgColor} ${config?.textColor} border-transparent flex items-center gap-1`}
                      >
                        {config && <config.icon className="h-3 w-3" />}
                        {config?.label}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
