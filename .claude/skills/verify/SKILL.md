---
name: verify
description: Run UpLine for real, with a local Supabase and Playwright, to prove a change works. Use before calling work done when it touches UI, auth, queries, migrations, seed data or an e2e spec.
---

# Verify

`scripts/check.sh` proves the code is consistent. This proves the app does what you changed, against a throwaway local database.

1. Run the specs that cover your change. Arguments go to `playwright test`:

   ```bash
   bash .claude/skills/verify/verify.sh voting --project=chromium
   ```

   The first run in a cloud session pulls images and applies every migration, so allow a few minutes. Later runs reuse the database.

2. If no spec covers your change, add one to `tests/e2e/` and run it. `tests/utils/login.ts` signs in as a voter or an admin.

3. Run the smoke set, which takes about two minutes:

   ```bash
   bash .claude/skills/verify/verify.sh --grep @smoke --project=chromium --project=cookie-consent
   ```

Report which specs you ran and their pass and fail counts. If you couldn't run something, say so instead of calling it verified.

## What to expect in a cloud session

- **Chromium only.** Firefox and WebKit run in CI, on a PR with the `full-e2e` label.
- **Two known failures.** In `link-wizard-candidate-verification`, two tests expect `open.spotify.com` to load, which the network blocks. They fail with `chrome-error://`. Any other failure is real.
- **No edge functions, storage or realtime.** They aren't started, as in CI, so image uploads and schedule imports can't be checked here.

## After changing a migration or `seed.sql`

The running database doesn't pick up the change. Throw it away, and the next run builds a new one:

```bash
pnpm exec supabase stop --no-backup
```

This only touches the local containers. `supabase db reset` can be pointed at a live project, so leave it alone.
