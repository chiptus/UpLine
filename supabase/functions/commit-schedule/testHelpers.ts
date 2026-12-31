// Shared setup for the commit-schedule*.test.ts integration tests.
// Run them from this directory against a local Supabase instance:
// deno test --allow-env --allow-net --allow-read
//
// They require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars.
// They test the commit_schedule RPC directly, which is the meaningful logic layer.
// The Edge Function itself is a thin auth + dispatch wrapper.

import { assertEquals, assertExists } from "jsr:@std/assert@1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import type { Database } from "../_shared/database.types.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

export function adminClient() {
  return createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY);
}

export async function getTestEditionId(
  db: ReturnType<typeof adminClient>,
): Promise<string> {
  const { data } = await db
    .from("festival_editions")
    .select("id")
    .limit(1)
    .single();
  assertExists(data, "No festival edition found — run test:setup first");
  return data.id;
}

export async function getTestUserId(
  db: ReturnType<typeof adminClient>,
): Promise<string> {
  const { data } = await db
    .from("admin_roles")
    .select("user_id")
    .limit(1)
    .single();
  assertExists(data, "No admin user found — run test:setup first");
  return data.user_id;
}

/** Fetches a fresh watermark for the edition, used right before each commit_schedule call so a test's own setup inserts don't make it stale. */
export async function getWatermark(
  db: ReturnType<typeof adminClient>,
  editionId: string,
): Promise<string> {
  const { data, error } = await db.rpc("commit_schedule__compute_watermark", {
    p_festival_edition_id: editionId,
  });
  assertEquals(error, null);
  assertExists(data, "commit_schedule__compute_watermark returned no data");
  return data;
}

const commitResultSchema = z.object({
  setsCreated: z.number(),
  setsUpdated: z.number(),
  setsArchived: z.number(),
});

/** Calls commit_schedule and validates its JSONB return against the known result shape. */
export async function callCommitSchedule(
  db: ReturnType<typeof adminClient>,
  args: Database["public"]["Functions"]["commit_schedule"]["Args"],
) {
  const { data, error } = await db.rpc("commit_schedule", args);
  return { data: error ? null : commitResultSchema.parse(data), error };
}
