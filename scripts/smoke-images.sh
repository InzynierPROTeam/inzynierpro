#!/usr/bin/env bash
set -euo pipefail

usage='Usage: scripts/smoke-images.sh <api image> <worker image>'
api_image=${1:?$usage}
worker_image=${2:?$usage}

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
project="inzpro-smoke-$(printf '%s' "$root" | git hash-object --stdin | cut -c1-8)"
api="$project-api"
worker="$project-worker"
app=$api
health_timeout_seconds=120
report_timeout_seconds=360
stop_timeout_seconds=30

compose() { docker compose -p "$project" -f "$root/docker-compose.test.yml" "$@"; }

cleanup() {
  docker rm --force "$api" "$worker" > /dev/null 2>&1 || true
  compose down --volumes --remove-orphans --timeout 1 > /dev/null 2>&1 || true
}

fail() {
  docker logs "$app" >&2 || true
  echo "$1" >&2
  exit 1
}

start() {
  docker run --detach --name "$app" --network "${project}_default" \
    --env DATABASE_URL=postgresql://inzpro_test:inzpro_test@postgres-test:5432/inzpro_test \
    --env FILE_STORAGE_ENDPOINT=http://minio-test:9000 \
    --env FILE_STORAGE_REGION=auto \
    --env FILE_STORAGE_BUCKET=inzpro-files-test \
    --env FILE_STORAGE_ACCESS_KEY_ID=inzpro_test \
    --env FILE_STORAGE_SECRET_ACCESS_KEY=inzpro_test \
    --env REDIS_URL=redis://:password@redis-test:6379 \
    "$@" > /dev/null
}

wait_until_healthy() {
  local state=
  for ((second = 0; second < health_timeout_seconds; second++)); do
    state=$(docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' "$app")
    case $state in
      'running healthy') return ;;
      exited* | dead* | *unhealthy) break ;;
    esac
    sleep 1
  done
  fail "The container did not become healthy: $state"
}

check_pdf_runtime() {
  docker exec --interactive --workdir /app/packages/backend "$app" node --input-type=module \
    < "$root/packages/backend/scripts/PdfRuntime.mjs" || fail 'The image cannot read a PDF'
}

wait_until_worker_reported() {
  local answer=
  for ((second = 0; second < report_timeout_seconds; second++)); do
    answer=$(docker exec "$api" wget -q -O - http://127.0.0.1:4000/api/v1/health-check/worker) || true
    if [[ $answer == '{"status":"ok"}' ]]; then
      return
    fi
    sleep 1
  done
  docker logs "$api" >&2 || true
  fail "The API did not learn of the worker: $answer"
}

stop() {
  docker stop --timeout "$stop_timeout_seconds" "$app" > /dev/null
  local status
  status=$(docker inspect --format '{{.State.ExitCode}}' "$app")
  if [[ $status != 0 && $status != 130 ]]; then
    fail "The container stopped with status $status"
  fi
  docker rm "$app" > /dev/null
}

trap cleanup EXIT

cleanup
compose up --detach --wait

echo "API: $api_image"
start \
  --env BETTER_AUTH_URL=http://localhost:4000 \
  --env BETTER_AUTH_SECRET=smoke-test-secret-that-protects-nothing \
  --env TRUSTED_ORIGINS=http://localhost:8001 \
  --env RESEND_API_KEY=re_smoke_test_sends_nothing \
  "$api_image"
wait_until_healthy
docker exec "$app" wget -q -O /dev/null http://127.0.0.1:4000/api/v1/qualification-paths/specializations ||
  fail 'The API cannot answer from the migrated database'
compose exec -T postgres-test psql -U inzpro_test -v ON_ERROR_STOP=1 < "$root/infra/postgres/test.sql"
compose exec -T postgres-test psql -U inzpro_test -v ON_ERROR_STOP=1 < "$root/infra/postgres/search-test.sql"
check_pdf_runtime

echo "Worker: $worker_image"
app=$worker
start "$worker_image"
wait_until_healthy
wait_until_worker_reported
docker exec "$app" node dist/status.js || fail 'The worker cannot report its queues'
check_pdf_runtime
stop

app=$api
stop

echo 'Both images passed their smoke test.'
