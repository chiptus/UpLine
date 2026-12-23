import { TEST_CONFIG } from "../config/test-env";
import { adminClient } from "./supabaseAdmin";

export const E2E_ROW_PREFIX = "e2e-";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);

/** Longer than any suite run, so the sweep never deletes rows a live run still uses. */
const ORPHAN_AGE_MS = 6 * 60 * 60 * 1000;

/**
 * Global setup sets this once per invocation, and Playwright passes it on to
 * every worker, so overlapping invocations get distinct prefixes.
 */
const RUN_ID_ENV = "E2E_RUN_ID";

export function ensureE2eRunId(): void {
  process.env[RUN_ID_ENV] ??= Date.now().toString(36);
}

/**
 * Per-test prefix; the run id separates overlapping invocations and the retry
 * index keeps a retried test from deleting rows a still-running attempt of the
 * same test created.
 */
export function e2eRunPrefix(testId: string, retry: number): string {
  const runId = process.env[RUN_ID_ENV];
  if (!runId) {
    throw new Error(`${RUN_ID_ENV} is unset; global setup must run first`);
  }
  return `${E2E_ROW_PREFIX}${runId}-${testId}-r${retry}-`;
}

export function isLocalE2eTarget(): boolean {
  return LOCAL_HOSTS.has(new URL(TEST_CONFIG.SUPABASE_URL).hostname);
}

/**
 * The service-role key bypasses RLS, so a remote target must be named
 * explicitly via TEST_SUPABASE_PROJECT_REF (the subdomain of the project URL)
 * to stop a mistyped URL from pointing destructive cleanup at the wrong project.
 */
export function assertSafeE2eTarget(): void {
  if (isLocalE2eTarget()) {
    return;
  }
  const { hostname } = new URL(TEST_CONFIG.SUPABASE_URL);

  const expectedRef = process.env.TEST_SUPABASE_PROJECT_REF;
  if (!expectedRef || hostname.split(".")[0] !== expectedRef) {
    throw new Error(
      `Refusing to run e2e data cleanup against ${hostname}: set TEST_SUPABASE_PROJECT_REF to this project's ref to confirm it is the dedicated test project.`,
    );
  }
}

/**
 * Deletes sets then artists whose names start with the prefix; never touches
 * other rows. `createdBefore` limits it to rows older than that instant.
 */
export async function deleteE2eRows(
  prefix: string,
  createdBefore?: Date,
): Promise<void> {
  assertSafeE2eTarget();
  if (!prefix.startsWith(E2E_ROW_PREFIX)) {
    throw new Error(`Refusing to delete rows with prefix "${prefix}"`);
  }

  // Sets first: they reference artists through set_artists.
  for (const table of ["sets", "artists"] as const) {
    let query = adminClient.from(table).delete().like("name", `${prefix}%`);
    if (createdBefore) {
      query = query.lt("created_at", createdBefore.toISOString());
    }
    const { error } = await query;
    if (error) {
      throw new Error(`E2E ${table} cleanup failed: ${error.message}`);
    }
  }
}

/**
 * Removes rows orphaned by crashed runs; run from global setup before the
 * suite. Only stale rows go, so a run sharing the project keeps its fixtures.
 */
export async function sweepE2eRows(): Promise<void> {
  await deleteE2eRows(E2E_ROW_PREFIX, new Date(Date.now() - ORPHAN_AGE_MS));
}
