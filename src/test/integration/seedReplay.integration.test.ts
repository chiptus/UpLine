// @vitest-environment node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const LOCAL_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const SEED_PATH = path.resolve(__dirname, "../../../supabase/seed.sql");

describe("supabase/seed.sql", () => {
  it("can be replayed without errors or duplicate rows", () => {
    applySeed();
    const before = countRows();

    applySeed();

    expect(countRows()).toBe(before);
  }, 60_000);
});

function applySeed() {
  psql(["--single-transaction", "--file", SEED_PATH]);
}

function countRows() {
  return psql([
    "--tuples-only",
    "--command",
    `SELECT format('%s.%s', table_schema, table_name),
       (xpath('/row/c/text()', query_to_xml(
         format('SELECT count(*) AS c FROM %I.%I', table_schema, table_name),
         false, true, '')))[1]::text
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
