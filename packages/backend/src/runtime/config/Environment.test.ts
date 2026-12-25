import { describe, expect, it } from '@effect/vitest'
import { type Config, ConfigProvider, Effect, Option, Redacted } from 'effect'

import { env, fileStorageEnv, processEnv, workerEnv } from './Environment.js'

const processVariables = { NODE_ENV: 'test', DATABASE_URL: 'postgres://db/app' }

const storageVariables = {
  FILE_STORAGE_ENDPOINT: 'http://storage.local',
  FILE_STORAGE_BUCKET: 'bucket',
  FILE_STORAGE_ACCESS_KEY_ID: 'key',
  FILE_STORAGE_SECRET_ACCESS_KEY: 'secret',
}

const loginSessionVariables = {
  REDIS_URL: 'redis://redis',
  BETTER_AUTH_URL: 'http://api.local',
  BETTER_AUTH_SECRET: 'auth-secret',
}

const workerVariables = { ...processVariables, ...loginSessionVariables }

const apiVariables = {
  ...workerVariables,
  ...storageVariables,
  TRUSTED_ORIGINS: ' http://a.local , http://b.local',
}

const read = <A>(config: Config.Config<A>, variables: Record<string, string>) =>
  config.parse(ConfigProvider.fromEnv({ env: variables }))

describe('Environment', () => {
  it.effect('gives a process its defaults and keeps the database address secret', () =>
    Effect.gen(function* () {
      const config = yield* read(processEnv, processVariables)

      expect(config).toMatchObject({ LOG_LEVEL: 'Info', DATABASE_POOL_SIZE: 20 })
      expect(JSON.stringify(config)).not.toContain('postgres')
      expect(Redacted.value(config.DATABASE_URL)).toBe(processVariables.DATABASE_URL)
    }),
  )

  it.effect('gives a worker its release and heartbeat file', () =>
    Effect.gen(function* () {
      expect(yield* read(workerEnv, workerVariables)).toMatchObject({
        RELEASE_SHA: 'development',
        WORKER_HEARTBEAT_FILE: '/tmp/inzpro-worker-heartbeat.json',
      })
    }),
  )

  it.effect('reads the settings of the API, with sign-in providers only when given', () =>
    Effect.gen(function* () {
      const withoutGoogle = yield* read(env, apiVariables)

      const withGoogle = yield* read(env, {
        ...apiVariables,
        GOOGLE_CLIENT_ID: 'client',
        GOOGLE_CLIENT_SECRET: 'google-secret',
        PORT: '8080',
      })

      expect(withoutGoogle).toMatchObject({
        PORT: 4000,
        AUTH_DATABASE_POOL_SIZE: 10,
        TRUSTED_ORIGINS: ['http://a.local', 'http://b.local'],
        GOOGLE: Option.none(),
        COOKIES_DOMAIN: Option.none(),
        ADMIN_BOOTSTRAP_TOKEN: Option.none(),
      })
      expect(withGoogle.PORT).toBe(8080)
      expect(Option.map(withGoogle.GOOGLE, google => google.clientId)).toEqual(
        Option.some('client'),
      )
    }),
  )

  it.effect('signs storage requests for any region unless one is named', () =>
    Effect.gen(function* () {
      expect(yield* read(fileStorageEnv, storageVariables)).toMatchObject({ region: 'auto' })
    }),
  )

  it.effect.each<{ readonly refused: string; readonly variables: Record<string, string> }>([
    { refused: 'an unknown environment', variables: { NODE_ENV: 'staging' } },
    { refused: 'an empty pool', variables: { DATABASE_POOL_SIZE: '0' } },
    { refused: 'a fraction of a connection', variables: { DATABASE_POOL_SIZE: '1.5' } },
  ])('refuses $refused', ({ variables }) =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(read(processEnv, { ...processVariables, ...variables }))

      expect(failure.message).toContain(Object.keys(variables)[0])
    }),
  )
})
