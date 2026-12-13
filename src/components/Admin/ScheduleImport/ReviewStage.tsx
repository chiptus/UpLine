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
    diff.conflicts.stageNameMismatches.every(
      (m) => stageMismatchResolutions[m.csvValue] != null,
    );

  function handleStageMismatchChange(
    csvValue: string,
    resolution: StageMismatchResolution,
  ) {
    const next = { ...stageMismatchResolutions, [csvValue]: resolution };
    setStageMismatchResolutions(next);
    rediffMutation.mutate(next, { onSuccess: setDiff });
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
      commitError={
        commitMutation.error?.message ?? rediffMutation.error?.message ?? null
      }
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
