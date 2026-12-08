#!/usr/bin/env bash
set -euo pipefail

base="${1:-HEAD}"
pattern='//|/\*|\*/|^[[:space:]]*#|^[[:space:]]*-- '

{
  git diff "$base" --unified=0 -- . ':!*.md' | grep -E '^[+-]' | grep -vE '^(\+\+\+|---) ' | cut -c2- || true
  git ls-files --others --exclude-standard -z -- . ':!*.md' | xargs -0 cat 2>/dev/null || true
} | grep -E "$pattern" || true
