import {
  type DiffResult,
  type OrphanResolution,
  type SetPayload,
  type StageMismatchResolution,
} from "./types";
import { getCommitStageName } from "./getCommitStageName";

export function buildCommitPayload(
  diff: DiffResult,
  stageMismatchResolutions: Record<string, StageMismatchResolution>,
  orphanResolutions: Record<string, OrphanResolution>,
): {
  watermark: string;
  artistsToCreate: { name: string; slug: string }[];
  stagesToCreate: { name: string }[];
  setsToCreate: SetPayload[];
  setsToUpdate: ({ id: string } & SetPayload)[];
  setIdsToArchive: string[];
} {
  const extraStagesToCreate: { name: string }[] = [];
  for (const mismatch of diff.conflicts.stageNameMismatches) {
    const resolution = stageMismatchResolutions[mismatch.csvValue];
    if (resolution?.action === "create") {
      extraStagesToCreate.push({ name: mismatch.csvValue });
    }
  }

  const setIdsToArchive = diff.conflicts.orphanedSets
    .filter((s) => (orphanResolutions[s.id] ?? "keep") === "archive")
    .map((s) => s.id);

  return {
    watermark: diff.watermark,
    artistsToCreate: diff.cleanOperations.artistsToCreate,
    stagesToCreate: [
      ...diff.cleanOperations.stagesToCreate,
      ...extraStagesToCreate,
    ],
    setsToCreate: diff.cleanOperations.setsToCreate.map((s) => ({
      ...s,
      stageName: getCommitStageName(s.stageName, stageMismatchResolutions),
    })),
    setsToUpdate: diff.cleanOperations.setsToUpdate.map((s) => ({
      ...s,
      stageName: getCommitStageName(s.stageName, stageMismatchResolutions),
    })),
    setIdsToArchive,
  };
}
