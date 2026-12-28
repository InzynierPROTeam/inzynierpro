import { Config, type Effect, Schema } from 'effect'

const defaultPort = 4000
const defaultAdminUrl = 'http://localhost:8002'
const defaultDatabasePoolSize = 20
const defaultAuthDatabasePoolSize = 10
export const developmentRelease = 'development'

const poolSize = (name: string, size: number) =>
  Config.schema(Schema.FiniteFromString.check(Schema.isInt(), Schema.isGreaterThan(0)), name).pipe(
    Config.withDefault(size),
  )

const processVariables = {
  NODE_ENV: Config.Literals(['development', 'test', 'production'], 'NODE_ENV'),
  LOG_LEVEL: Config.LogLevel('LOG_LEVEL').pipe(Config.withDefault('Info')),
  DATABASE_URL: Config.Redacted('DATABASE_URL'),
  DATABASE_POOL_SIZE: poolSize('DATABASE_POOL_SIZE', defaultDatabasePoolSize),
  RELEASE_SHA: Config.NonEmptyString('RELEASE_SHA').pipe(Config.withDefault(developmentRelease)),
}

const redisVariables = { REDIS_URL: Config.Redacted('REDIS_URL') }

export const processEnv = Config.all(processVariables)

const orFallback = <Value>(config: Config.Config<Value>, fallback: Value) =>
  Config.orElse(config, () => Config.succeed(fallback))

export const oneOffEnv = Config.all({
  NODE_ENV: orFallback(processVariables.NODE_ENV, 'development'),
  LOG_LEVEL: orFallback(processVariables.LOG_LEVEL, 'Info'),
  RELEASE_SHA: orFallback(processVariables.RELEASE_SHA, developmentRelease),
})

export const fileStorageEnv = Config.all({
  endpoint: Config.URL('FILE_STORAGE_ENDPOINT'),
  region: Config.NonEmptyString('FILE_STORAGE_REGION').pipe(Config.withDefault('auto')),
  bucket: Config.NonEmptyString('FILE_STORAGE_BUCKET'),
  accessKeyId: Config.NonEmptyString('FILE_STORAGE_ACCESS_KEY_ID'),
  secretAccessKey: Config.Redacted('FILE_STORAGE_SECRET_ACCESS_KEY'),
})

export type ProcessEnv = Effect.Success<typeof processEnv>

export const workerEnv = Config.all({
  ...processVariables,
  ...redisVariables,
  WORKER_HEARTBEAT_FILE: Config.NonEmptyString('WORKER_HEARTBEAT_FILE').pipe(
    Config.withDefault('/tmp/inzpro-worker-heartbeat.json'),
  ),
})

export type WorkerEnv = Effect.Success<typeof workerEnv>

export const env = Config.all({
  ...processVariables,
  AUTH_DATABASE_POOL_SIZE: poolSize('AUTH_DATABASE_POOL_SIZE', defaultAuthDatabasePoolSize),
  PORT: Config.Port('PORT').pipe(Config.withDefault(defaultPort)),
  TRUSTED_ORIGINS: Config.Array(
    Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString)),
    'TRUSTED_ORIGINS',
  ),
  ...redisVariables,
  BETTER_AUTH_URL: Config.URL('BETTER_AUTH_URL'),
  BETTER_AUTH_SECRET: Config.Redacted('BETTER_AUTH_SECRET'),
  ADMIN_URL: Config.URL('ADMIN_URL').pipe(Config.withDefault(new URL(defaultAdminUrl))),
  GOOGLE: Config.all({
    clientId: Config.NonEmptyString('GOOGLE_CLIENT_ID'),
    clientSecret: Config.Redacted('GOOGLE_CLIENT_SECRET'),
  }).pipe(Config.option),
  COOKIES_DOMAIN: Config.option(Config.NonEmptyString('COOKIES_DOMAIN')),
  TRUSTED_CLIENT_IP_HEADER: Config.option(Config.NonEmptyString('TRUSTED_CLIENT_IP_HEADER')),
  ADMIN_BOOTSTRAP_TOKEN: Config.option(Config.Redacted('ADMIN_BOOTSTRAP_TOKEN')),
  FILE_STORAGE: fileStorageEnv,
})

export type Env = Effect.Success<typeof env>
