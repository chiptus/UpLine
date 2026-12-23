import {
  ensureE2eRunId,
  isLocalE2eTarget,
  sweepE2eRows,
} from "../utils/e2eData";

/**
 * Local databases are rebuilt from seed.sql, so only a remote project can
 * accumulate rows orphaned by a crashed run.
 */
export default async function globalSetup() {
  ensureE2eRunId();

  if (isLocalE2eTarget()) {
    return;
  }

  await sweepE2eRows();
}
