#!/usr/bin/env bash
#
# Runs Playwright tests against the real app and a throwaway local Supabase.
# Arguments go to `playwright test`: spec names, --grep, --project.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../../.."

CONFIG=playwright.config.ts

# Always overwritten, so a staging or prod value in the shell is never used.
# The key is the Supabase CLI's published local demo key, not a secret.
export VITE_SUPABASE_URL="http://127.0.0.1:54321"
export VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"
unset TEST_SUPABASE_URL TEST_SUPABASE_SERVICE_ROLE_KEY TEST_MAILPIT_URL PLAYWRIGHT_BASE_URL

main() {
  if [[ "${CLAUDE_CODE_REMOTE:-}" == "true" ]]; then
    prepare_cloud_container
  fi
  start_supabase
  pnpm exec playwright test --config "$CONFIG" "$@"
}

prepare_cloud_container() {
  CONFIG=.claude/skills/verify/playwright.config.ts
  export PATH="/opt/node24/bin:$PATH"

  # The CLI's default registry, public.ecr.aws, rate-limits cloud containers.
  export SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io
  # Realtime only listens on IPv6, which these containers don't have, and
  # without this the CLI still runs it once to set up its schema.
  export SUPABASE_REALTIME_ENABLED=false

  if ! docker info > /dev/null 2>&1; then
    setsid dockerd > /tmp/dockerd.log 2>&1 < /dev/null &
    timeout 30 bash -c 'until docker info > /dev/null 2>&1; do sleep 1; done'
  fi

  # check.sh installs without lifecycle scripts, so the CLI binary is missing.
  pnpm install --frozen-lockfile --ignore-scripts
  pnpm exec supabase --version > /dev/null 2>&1 || pnpm rebuild supabase
}

# Same services as .github/workflows/e2e-run.yml. A first start applies every
# migration and seed.sql.
start_supabase() {
  if pnpm exec supabase status > /dev/null 2>&1; then
    return
  fi
  pnpm exec supabase start -x realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
}

main "$@"
