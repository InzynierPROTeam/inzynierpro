import { databaseLayer } from '@inzpro/db'
import { Config, Effect, Layer } from 'effect'

export const databaseLayerFromConfig = (maxConnections: number) =>
  Layer.unwrap(
    Effect.map(Config.Redacted('DATABASE_URL'), url => databaseLayer({ url, maxConnections })),
  )
