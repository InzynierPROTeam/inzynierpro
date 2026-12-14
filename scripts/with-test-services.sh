#!/usr/bin/env bash
set -euo pipefail

api() { pnpm --filter @inzpro/api "$@"; }

teardown() {
  local output
  output="$(api services:test:down 2>&1)" || {
    printf '%s\n' "$output" >&2
    return 1
  }
}

trap teardown EXIT

api services:test:up
api migrate:test
"$@"
