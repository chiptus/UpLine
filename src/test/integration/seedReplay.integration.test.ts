// @vitest-environment node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const LOCAL_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const SEED_PATH = path.resolve(__dirname, "../../../supabase/seed.sql");

describe("supabase/seed.sql", () => {
  it("can be replayed without errors or duplicate rows", () => {
    applySeed();
    const before = snapshotRows();

    applySeed();

    expect(snapshotRows()).toBe(before);
  }, 60_000);
});

function applySeed() {
  psql(["--single-transaction", "--file", SEED_PATH]);
}

/** Row count and identity hash per seeded table. */
function snapshotRows() {
  // set_artists is identified by its link: the seed deletes and reinserts some
  // sets, so those rows get new surrogate ids on every replay.
  return psql([
    "--tuples-only",
    "--command",
    `SELECT format('%s.%s', table_schema, table_name),
       query_to_xml(
         format(
           $q$SELECT count(*), md5(string_agg(%1$s, ',' ORDER BY %1$s)) AS ids
             FROM %2$I.%3$I t$q$,
           CASE table_name
             WHEN 'set_artists' THEN $k$concat(t.set_id, t.artist_id)$k$
             ELSE $k$to_jsonb(t)->>'id'$k$
           END,
           table_schema, table_name),
         false, true, '')
     FROM information_schema.tables
     WHERE table_type = 'BASE TABLE'
       AND (table_schema = 'public'
         OR (table_schema = 'auth' AND table_name IN ('users', 'identities')))
     ORDER BY 1`,
  ]);
}

function psql(args: string[]) {
  return execFileSync(
    "psql",
    [LOCAL_DB_URL, "--quiet", "--set", "ON_ERROR_STOP=1", ...args],
    { encoding: "utf8", stdio: "pipe", timeout: 30_000 },
  );
}
