#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
project="inzpro-test-$(printf '%s' "$root" | git hash-object --stdin | cut -c1-8)"
lock="$root/.turbo/test-services.lock"

compose() { docker compose -p "$project" -f "$root/docker-compose.test.yml" "$@"; }

published_port() {
  local address
  address=$(compose port "$1" "$2") || return
  printf '%s' "${address##*:}"
}

free_ports() {
  node --input-type=module --eval '
    import { randomInt } from "node:crypto"
    import { createServer } from "node:net"
    const canListen = (port, host) => new Promise(resolve => {
      const server = createServer()
        .once("error", error => resolve(error.code !== "EADDRINUSE"))
        .listen(port, host, () => server.close(() => resolve(true)))
    })
    const isFree = async port =>
      (await canListen(port, "127.0.0.1")) && (await canListen(port, "::1")) && (await canListen(port))
    const ports = new Set()
    while (ports.size < 3) {
      const port = randomInt(20000, 32000)
      if (await isFree(port)) ports.add(port)
    }
    console.log([...ports].join(" "))
  '
}

remove_services() { compose down --volumes --remove-orphans --timeout 1; }

mkdir -p "$root/.turbo"

if ! mkdir "$lock" 2> /dev/null; then
  echo "Tests of this checkout are already running. Wait for them, or remove what a crashed run left:" >&2
  echo "  docker compose -p $project -f docker-compose.test.yml down --volumes && rmdir $lock" >&2
  exit 1
fi

run_in_own_group() {
  local status=0
  set -m
  "$@" < /dev/null &
  group=$!
  set +m
  wait "$group" || status=$?
  while kill -0 "$group" 2> /dev/null; do
    wait "$group" || status=$?
  done
  return "$status"
}

interrupt() {
  kill "-$stop_signal" -- "-$group" 2> /dev/null || true
  stop_signal=TERM
}

teardown() {
  trap '' INT TERM
  local output status=0
  output=$(run_in_own_group remove_services 2>&1) || {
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

remove_services
compose up --detach --wait

postgres_port=$(published_port postgres-test 5432)
redis_port=$(published_port redis-test 6379)
minio_port=$(published_port minio-test 9000)
export DATABASE_URL="postgresql://inzpro_test:inzpro_test@127.0.0.1:$postgres_port/inzpro_test"
export REDIS_URL="redis://:password@127.0.0.1:$redis_port"
export FILE_STORAGE_ENDPOINT="http://127.0.0.1:$minio_port"

pnpm --filter @inzpro/api migrate:test

compose exec -T postgres-test createdb -U inzpro_test inzpro_test_worker_app
export WORKER_TEST_DATABASE_URL="${DATABASE_URL}_worker_app"

group=
stop_signal=INT
trap interrupt INT TERM
run_in_own_group "$@"
