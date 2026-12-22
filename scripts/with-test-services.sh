#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
project="inzpro-test-$(printf '%s' "$root" | git hash-object --stdin | cut -c1-8)"
lock="${TMPDIR:-/tmp}/$project.lock"

compose() { docker compose -p "$project" -f "$root/docker-compose.test.yml" "$@"; }

published_port() {
  local address
  address=$(compose port "$1" "$2") || return
  printf '%s' "${address##*:}"
}

# Below the ephemeral range, so Docker and servers listening on port 0 do not take them before E2E starts.
free_ports() {
  node --input-type=module --eval '
    import { randomInt } from "node:crypto"
    import { createServer } from "node:net"
    const isFree = port => new Promise(resolve => {
      const server = createServer()
        .once("error", () => resolve(false))
        .listen(port, () => server.close(() => resolve(true)))
    })
    const ports = new Set()
    while (ports.size < 3) {
      const port = randomInt(20000, 32000)
      if (await isFree(port)) ports.add(port)
    }
    console.log([...ports].join(" "))
  '
}

if ! mkdir "$lock" 2> /dev/null; then
  echo "Tests of this checkout are already running. Wait for them, or remove what a crashed run left:" >&2
  echo "  docker compose -p $project -f docker-compose.test.yml down --volumes && rmdir $lock" >&2
  exit 1
fi

teardown() {
  local output status=0
  output=$(compose down --volumes --remove-orphans 2>&1) || {
    status=1
    printf '%s\n' "$output" >&2
  }
  rmdir "$lock"
  return "$status"
}

trap teardown EXIT

ports=$(free_ports)
read -r E2E_API_PORT E2E_PLATFORM_PORT E2E_ADMIN_PORT <<< "$ports"
export E2E_API_PORT E2E_PLATFORM_PORT E2E_ADMIN_PORT

compose up --detach --wait

postgres_port=$(published_port postgres-test 5432)
redis_port=$(published_port redis-test 6379)
minio_port=$(published_port minio-test 9000)
export DATABASE_URL="postgresql://inzpro_test:inzpro_test@127.0.0.1:$postgres_port/inzpro_test"
export REDIS_URL="redis://:password@127.0.0.1:$redis_port"
export FILE_STORAGE_ENDPOINT="http://127.0.0.1:$minio_port"

pnpm --filter @inzpro/api migrate:test
"$@"
