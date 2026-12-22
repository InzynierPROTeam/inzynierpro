#!/usr/bin/env bash
# Runs a command against its own PostgreSQL, Redis and MinIO, so several worktrees can test at once.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
project="inzpro-test-$(printf '%s' "$root" | git hash-object --stdin | cut -c1-8)"

compose() { docker compose -p "$project" -f "$root/docker-compose.test.yml" "$@"; }

published_port() {
  local address
  address=$(compose port "$1" "$2")
  printf '%s' "${address##*:}"
}

free_ports() {
  node --input-type=module --eval '
    import { createServer } from "node:net"
    const servers = await Promise.all(
      Array.from({ length: 3 }, () => new Promise(resolve => {
        const server = createServer().listen(0, () => resolve(server))
      })),
    )
    console.log(servers.map(server => server.address().port).join(" "))
    servers.forEach(server => server.close())
  '
}

if [[ -n "$(compose ps --quiet)" ]]; then
  echo "Test services of this checkout are already running. Wait for the other run, or remove what a crashed run left:" >&2
  echo "  docker compose -p $project -f docker-compose.test.yml down --volumes" >&2
  exit 1
fi

teardown() {
  local output
  output=$(compose down --volumes --remove-orphans 2>&1) || {
    printf '%s\n' "$output" >&2
    return 1
  }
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
