import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buildCommitPayload } from "@/services/scheduleImport/buildCommitPayload";
import {
  callCommitSchedule,
  callDiffSchedule,
} from "@/services/scheduleImport/api";
import {
  type CommitResult,
  type CsvRow,
  type DiffResult,
  type OrphanResolution,
  type StageChoice,
  type StageMismatchResolution,
} from "@/services/scheduleImport/types";
import { artistsKeys } from "@/api/artists/types";
import { setsKeys } from "@/api/sets/types";
import { stagesKeys } from "@/api/stages/types";
import { useStagesByEditionQuery } from "@/api/stages/useStagesByEdition";
import type { RevealLevel } from "@/lib/scheduleReveal";
import { DiffReviewStep } from "./DiffReviewStep";

type Props = {
  festivalEditionId: string;
  initialDiff: DiffResult;
  rows: CsvRow[];
  timezone: string;
  currentRevealLevel: RevealLevel;
  onCommitted: (result: CommitResult) => void;
  onReset: () => void;
};

export function ReviewStage({
  festivalEditionId,
  initialDiff,
  rows,
  timezone,
  currentRevealLevel,
  onCommitted,
  onReset,
}: Props) {
  const queryClient = useQueryClient();
  const stagesQuery = useStagesByEditionQuery(festivalEditionId);
  const dbStages = stagesQuery.data ?? [];
  const [diff, setDiff] = useState(initialDiff);
  // True from a stage answer until its re-diff lands, so a failed re-diff can't
  // leave a stale (guess-matched) diff committable.
  const [diffStale, setDiffStale] = useState(false);

  const [stageMismatchResolutions, setStageMismatchResolutions] = useState<
    Record<string, StageMismatchResolution>
  >(() =>
    Object.fromEntries(
      diff.conflicts.stageNameMismatches.map((m) => [
        m.csvValue,
        { action: "map" as const, dbStageName: m.closestDbValue },
      ]),
    ),
  );
  const [orphanResolutions, setOrphanResolutions] = useState<
    Record<string, OrphanResolution>
  >({});

  // Artist-less sets are matched inside the diff, so a changed stage answer
  // needs a fresh diff — the commit payload can only rewrite stageName.
  const rediffMutation = useMutation({
    mutationFn: (resolutions: Record<string, StageMismatchResolution>) =>
      callDiffSchedule(
        festivalEditionId,
        timezone,
        rows,
        toStageChoices(resolutions, dbStages),
      ),
  });

  const commitMutation = useMutation({
    mutationFn: () => {
      const payload = buildCommitPayload(
        diff,
        stageMismatchResolutions,
        orphanResolutions,
      );
      return callCommitSchedule(festivalEditionId, payload);
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: setsKeys.all });
      queryClient.invalidateQueries({
        queryKey: stagesKeys.byEdition(festivalEditionId),
      });
      queryClient.invalidateQueries({ queryKey: artistsKeys.all });
      onCommitted(result);
    },
  });

  const canCommit =
    !rediffMutation.isPending &&
    !diffStale &&
    diff.conflicts.stageNameMismatches.every(
      (m) => stageMismatchResolutions[m.csvValue] != null,
    );

  function handleStageMismatchChange(
    csvValue: string,
    resolution: StageMismatchResolution,
  ) {
    if (stagesQuery.data == null) return;
    const next = { ...stageMismatchResolutions, [csvValue]: resolution };
    setStageMismatchResolutions(next);
    rediff(next);
  }

  function rediff(resolutions: Record<string, StageMismatchResolution>) {
    setDiffStale(true);
    rediffMutation.mutate(resolutions, {
      onSuccess: (fresh) => {
        setDiff(fresh);
        setDiffStale(false);
        // A re-diff can move sets between matched and orphaned; drop answers
        // for sets that are no longer orphans.
        const orphanIds = new Set(
          fresh.conflicts.orphanedSets.map((s) => s.id),
        );
        setOrphanResolutions((prev) =>
          Object.fromEntries(
            Object.entries(prev).filter(([id]) => orphanIds.has(id)),
          ),
        );
      },
    });
  }

  return (
    <DiffReviewStep
      diff={diff}
      timezone={timezone}
      dbStages={dbStages}
      stageMismatchResolutions={stageMismatchResolutions}
      orphanResolutions={orphanResolutions}
      onStageMismatchChange={handleStageMismatchChange}
      onOrphanChange={(setId, resolution) =>
        setOrphanResolutions((prev) => ({ ...prev, [setId]: resolution }))
      }
      onCommit={() => commitMutation.mutate()}
      onReset={onReset}
      committing={commitMutation.isPending}
      commitError={commitMutation.error?.message ?? null}
      rediffError={rediffMutation.error?.message ?? null}
      onRetryRediff={() => rediff(stageMismatchResolutions)}
      canCommit={canCommit}
      currentRevealLevel={currentRevealLevel}
    />
  );
}

function toStageChoices(
  resolutions: Record<string, StageMismatchResolution>,
  dbStages: { id: string; name: string }[],
): Record<string, StageChoice> {
  const choices: Record<string, StageChoice> = {};
  for (const [csvValue, resolution] of Object.entries(resolutions)) {
    if (resolution.action === "create") {
      choices[csvValue] = { action: "create" };
      continue;
    }
    const stage = dbStages.find((s) => s.name === resolution.dbStageName);
    if (stage) choices[csvValue] = { action: "map", dbStageId: stage.id };
  }
  return choices;
}
