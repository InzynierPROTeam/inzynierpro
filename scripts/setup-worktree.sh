#!/usr/bin/env bash
# Creates each missing .env from its tracked example. Existing files stay as they are.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

git ls-files 'apps/*/.env.example' 'packages/*/.env.example' | while read -r example; do
  target=${example%.example}
  if [[ ! -e "$target" ]]; then
    cp "$example" "$target"
    echo "Created $target"
  fi
done
