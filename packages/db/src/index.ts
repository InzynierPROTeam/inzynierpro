import { PgClient } from '@effect/sql-pg'
import { Duration, type Redacted, String } from 'effect'

const connectionTimeout = Duration.seconds(10)

export type DatabaseConfig = {
  readonly url: Redacted.Redacted
  readonly maxConnections: number
}

export const databaseLayer = (config: DatabaseConfig) =>
  PgClient.layer({
    url: config.url,
    maxConnections: config.maxConnections,
    connectTimeout: connectionTimeout,
    acquireTimeout: connectionTimeout,
    transformQueryNames: String.camelToSnake,
    transformResultNames: String.snakeToCamel,
  })
