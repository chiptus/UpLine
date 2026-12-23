import type { StageMismatchResolution } from "./types";

/**
 * Turns a CSV stage name into the one the commit will write: with "Mainstage"
 * mapped to "Main Stage" in the review, "Mainstage" returns "Main Stage"; any
 * other name comes back as is. Shared by the change preview and the commit
 * payload so the two can't disagree.
 */
export function getCommitStageName(
  csvStageName: string | null,
  resolutions: Record<string, StageMismatchResolution>,
): string | null {
  if (!csvStageName) return null;
  const resolution = resolutions[csvStageName];
  return resolution?.action === "map" ? resolution.dbStageName : csvStageName;
}
