import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { defineConfig } from 'vitest/config'

const startUpTimeout = 60_000

process.loadEnvFile(new URL('./.env.test', import.meta.url))

const databaseUrl = process.env.WORKER_TEST_DATABASE_URL

if (databaseUrl === undefined) {
  throw new Error('Run the worker tests through scripts/with-test-services.sh.')
}

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: databaseUrl,
      WORKER_HEARTBEAT_FILE: join(tmpdir(), `inzpro-worker-heartbeat-test-${process.pid}.json`),
    },
    testTimeout: startUpTimeout,
    hookTimeout: startUpTimeout,
  },
})
