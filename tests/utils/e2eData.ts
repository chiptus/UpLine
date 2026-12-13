import { TEST_CONFIG } from "../config/test-env";
import { adminClient } from "./supabaseAdmin";

export const E2E_ROW_PREFIX = "e2e-";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);

/**
 * Per-test prefix; the retry index keeps a retried test from deleting rows a
 * still-running attempt of the same test created.
 */
export function e2eRunPrefix(testId: string, retry: number): string {
  return `${E2E_ROW_PREFIX}${testId}-r${retry}-`;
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

/** Deletes sets then artists whose names start with the prefix; never touches other rows. */
export async function deleteE2eRows(prefix: string): Promise<void> {
  assertSafeE2eTarget();
  if (!prefix.startsWith(E2E_ROW_PREFIX)) {
    throw new Error(`Refusing to delete rows with prefix "${prefix}"`);
  }

  // Sets first: they reference artists through set_artists.
  const sets = await adminClient
    .from("sets")
    .delete()
    .like("name", `${prefix}%`);
  if (sets.error) {
    throw new Error(`E2E set cleanup failed: ${sets.error.message}`);
  }

  const artists = await adminClient
    .from("artists")
    .delete()
    .like("name", `${prefix}%`);
  if (artists.error) {
    throw new Error(`E2E artist cleanup failed: ${artists.error.message}`);
  }
}

/** Removes rows orphaned by crashed runs; run from global setup before the suite. */
export async function sweepE2eRows(): Promise<void> {
  await deleteE2eRows(E2E_ROW_PREFIX);
}
