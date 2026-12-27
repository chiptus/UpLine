# UpLine

A collaborative festival voting app: a React SPA on Vercel, with Supabase for the database, auth and edge functions.

## Checks

Run `bash scripts/check.sh` before you call work done. CI runs the same script, so passing here means passing there. It covers types, formatting, lint, unit tests and whether the e2e specs load.

It doesn't run these, because they need a local Supabase:

- `pnpm test:integration` for `*.integration.test.ts`.
- `pnpm test:e2e` for Playwright. CI runs only the `@smoke` tests on a PR; the `full-e2e` label runs the whole suite.

The dev server is on port 8080, not Vite's default.

## Databases and deploys

- Ship schema changes as migration files and let CI apply them. Never run `supabase db push` or `supabase db reset`: they act on whichever project the CLI is linked to, which can be a live one.
- Merging to `main` is the maintainer's step. A merge that touches `supabase/migrations/` or `supabase/functions/` deploys to production straight away.
- Leave the `staging` label and the `/db-fix` and `/db-force-push` PR comments to the maintainer. Each one changes the shared staging database.

## Code conventions

- **Server state**: put queries and mutations in `src/api/`, one folder per feature, laid out as in `docs/adr/0001-api-modules.md`. Route loaders and components then share one definition of each query.
- **Hook names**: end query hooks in `Query` and mutation hooks in `Mutation`, so a call site shows which one it is.
- **Mutations**: prefer `mutation.mutate(variables, { onSuccess, onError })` to `mutateAsync` in a `try`/`catch`, so errors go through TanStack Query's own path.
- **Forms**: use react-hook-form for every form, with `@hookform/resolvers` when it needs a schema, so validation works the same everywhere.
- **Dialogs**: give every `DialogHeader` both a `DialogTitle` and a `DialogDescription`. Radix logs an accessibility warning without them.
- **Functions**: use `function name() {}` for components and named functions. Lint enforces it, and hoisting is what makes the file order below work.
- **File order**: put the main logic first (the component, the `describe` block, the main export) and helpers below it, so opening a file shows what it does. This is deliberate, so don't flag it in review.
- **Component size**: extract a section of JSX and logic once it passes about 30 lines or gets reused, and split components over 150 lines, where lint starts to warn. Page-specific pieces go in `components/PageName/`.
- **Imports**: import from the file itself. No barrel files, and no `export ... from` unless it's specifically required, so every import leads to the real source.
- **Class names**: use `cn` for conditional classes instead of template literals, because it also resolves conflicting Tailwind classes.
- **Edge functions**: type the client as `createClient<Database>(...)` in functions you add or touch, so RPC calls are type-checked. Leave the others as they are (`docs/adr/0009-generate-types-against-staging-migrate.md`).

### Comments

- Explain why, not what. A comment that restates the code is wrong as soon as the code changes.
- Comment only what would surprise a reader: a hidden constraint, or a workaround for a specific bug. If a comment makes up for a bad name or a tangled function, fix the code instead.
- Update nearby comments when you change code, because a stale one is worse than none.
- Leave out commented-out code, and give every TODO an owner or an issue link so it can be followed up.
- When a function needs a comment, prefer a JSDoc block above it, so editors show it on hover.

## Git

- **Names**: before you name a branch, commit or PR, read `docs/git-conventions.md`. An assigned `claude/...` branch is only a placeholder, so create and push the convention-named one instead.
- **Commits**: after a code change, suggest committing it with a message, unless other files are already staged.
- **PRs**: before you open or update one, read `.claude/skills/create-pr/SKILL.md` itself and follow it, however the task started. Summaries of it have lost rules.
- **Check-ins**: don't schedule reminders or triggers to re-check a PR unless you're asked to. PR event subscriptions already cover it.

## Where to look

- **Domain terms and past decisions**: `CONTEXT.md` and `docs/adr/`. Read the parts that touch your area first; `docs/agents/domain.md` says how.
- **Issues**: they live in Linear, team `UPL`, through `npx linearis`. PRs are on GitHub, including external ones that need triage. See `docs/agents/issue-tracker.md` and `docs/agents/triage-labels.md`.
- **Autonomic pipeline**: `docs/agents/autonomic-issues.md` is the playbook for the triage and fix routines.
- **Environments**: `docs/ENVIRONMENTS.md` covers local, staging and production.
