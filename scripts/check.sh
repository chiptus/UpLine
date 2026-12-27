#!/usr/bin/env bash
#
# The one command that decides whether a change is ready: CI runs it on every
# PR. Database, edge function and e2e tests need Supabase images, which are too
# slow to pull here, so they stay in their own workflows.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Cloud containers default to Node 22 but ship 24 here.
if [[ -d /opt/node24/bin ]]; then
  export PATH="/opt/node24/bin:$PATH"
fi

# Always overwritten, so no test can reach a real project from an inherited shell.
export VITE_SUPABASE_URL="http://127.0.0.1:54321"
export VITE_SUPABASE_PUBLISHABLE_KEY="fake-key-for-checks"

# Makes vitest reject a stray `.only` and never write missing snapshots.
export CI=true

LOGS="$(mktemp -d)"
trap 'rm -rf "$LOGS"' EXIT
FAILED=()

main() {
  local required
  required="$(tr -d 'v \n' < .nvmrc)"
  if [[ "$(node -p 'process.versions.node.split(".")[0]')" != "${required%%.*}" ]]; then
    echo "Node ${required%%.*} is required (see .nvmrc), found $(node -v)" >&2
    exit 1
  fi

  run_all install
  stop_if_failed

  run_all typecheck format lint e2e_specs_load
  run_all unit_tests
  stop_if_failed

  echo "All checks passed"
}

install() { pnpm install --frozen-lockfile --ignore-scripts; }
typecheck() { pnpm run typecheck; }
format() { pnpm run format:check; }
# Not `pnpm run lint`: that passes --fix, which hides problems by editing files.
lint() { pnpm exec oxlint . --quiet; }
# Only proves the specs parse and import; running them needs Supabase.
e2e_specs_load() { pnpm exec playwright test --list --reporter=list; }
unit_tests() { pnpm exec vitest run; }

run_all() {
  local name i
  local pids=()
  for name in "$@"; do
    "$name" > "$LOGS/$name" 2>&1 < /dev/null &
    pids+=("$!")
  done
  i=0
  for name in "$@"; do
    if wait "${pids[$i]}"; then
      echo "ok    $name"
    else
      echo "FAIL  $name"
      FAILED+=("$name")
    fi
    i=$((i + 1))
  done
}

stop_if_failed() {
  local name
  [[ ${#FAILED[@]} -eq 0 ]] && return
  for name in "${FAILED[@]}"; do
    echo
    echo "----- $name -----"
    tail -n 60 "$LOGS/$name"
  done
  echo
  echo "Failed: ${FAILED[*]}"
  exit 1
}

main "$@"
