import { PgClient } from '@effect/sql-pg'
import { Duration, Effect, Layer, Redacted, String } from 'effect'
import { env } from '~db/lib/env.js'

const defaultMaxConnections = 20
const connectionTimeout = Duration.seconds(10)

export type DatabaseConfig = {
  readonly url: Redacted.Redacted
  readonly maxConnections?: number | undefined
}

export const databaseLayer = (config: DatabaseConfig) =>
  PgClient.layer({
    url: config.url,
    maxConnections: config.maxConnections ?? defaultMaxConnections,
    connectTimeout: connectionTimeout,
    acquireTimeout: connectionTimeout,
    transformQueryNames: String.camelToSnake,
    transformResultNames: String.snakeToCamel,
  })

export const databaseLayerFromConfig = Layer.unwrap(
  Effect.map(env, config => databaseLayer({ url: config.DATABASE_URL })),
)
