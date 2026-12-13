import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdmin } from "../_shared/auth.ts";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { SET_TYPES } from "../_shared/setTypes.ts";
import type { Database } from "../_shared/database.types.ts";
import { computeDiff } from "./computeDiff.ts";
import { fetchAllRows } from "./fetchAllRows.ts";

async function fetchWatermark(
  db: SupabaseClient<Database>,
  festivalEditionId: string,
): Promise<string> {
  const { data, error } = await db.rpc("commit_schedule__compute_watermark", {
    p_festival_edition_id: festivalEditionId,
  });
  if (error) throw error;
  return data;
}

function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// Drop case-insensitive duplicates, keeping the first occurrence's casing.
// Mirrors parseCsv's dedupeArtists so a direct (non-wizard) caller can't skew
// the diff's roster key or send duplicate slugs downstream.
function dedupeArtists(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const csvRowSchema = z
  .object({
    artists: z.array(z.string().trim().min(1)).transform(dedupeArtists),
    setType: z
      .enum(SET_TYPES)
      .nullish()
      .transform((v) => v ?? null),
    setName: z.string().optional(),
    stage: z.string().optional(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD")
      .optional(),
    startTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "startTime must be HH:MM")
      .optional(),
    endTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "endTime must be HH:MM")
      .optional(),
    description: z.string().optional(),
  })
  .refine((row) => row.artists.length > 0 || row.setName?.trim(), {
    message: "A row without artists must have a set name",
  });

const stageChoiceSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("map"), dbStageId: z.string().uuid() }),
  z.object({ action: z.literal("create") }),
]);

const diffRequestSchema = z.object({
  festivalEditionId: z.string().uuid(),
  timezone: z.string().min(1).refine(isValidTimezone, "Invalid IANA timezone"),
  rows: z
    .array(csvRowSchema)
    .max(5000, "Too many rows — split the import (max 5000 rows)"),
  stageChoices: z.record(stageChoiceSchema).default({}),
});

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const auth = await requireAdmin(req);
  if (auth.errorResponse) {
    return new Response(auth.errorResponse.body, {
      status: auth.errorResponse.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const parsed = diffRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(
        JSON.stringify({
          error: "Invalid request",
          issues: parsed.error.issues,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const { festivalEditionId, timezone, rows, stageChoices } = parsed.data;

    const db = auth.adminClient;

    // Captured before the sets read so it can never be older than the diff's data.
    const watermark = await fetchWatermark(db, festivalEditionId);

    const [dbStages, dbSets, dbArtists] = await Promise.all([
      fetchAllRows((from, to) =>
        db
          .from("stages")
          .select("id, name")
          .eq("festival_edition_id", festivalEditionId)
          .eq("archived", false)
          .order("id")
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        db
          .from("sets")
          .select(
            "id, name, description, stage_id, time_start, time_end, status, set_type, set_artists(artist_id, artists(id, name, slug))",
          )
          .eq("festival_edition_id", festivalEditionId)
          .eq("archived", false)
          .order("time_start", { nullsFirst: false })
          .order("id")
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        db
          .from("artists")
          .select("id, name, slug")
          .eq("archived", false)
          .order("id")
          .range(from, to),
      ),
    ]);

    const result = computeDiff(
      rows,
      dbStages,
      dbSets,
      dbArtists,
      timezone,
      stageChoices,
    );

    return new Response(JSON.stringify({ ...result, watermark }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("diff-schedule error:", error);
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
