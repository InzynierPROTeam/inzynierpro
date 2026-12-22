import { NodeHttpServer } from '@effect/platform-node'
import { Effect, Layer, References } from 'effect'
import { httpServerLayer } from '~api/http.js'
import { EmailTest } from '~api/lib/email.js'
import { env } from '~api/lib/env.js'

import { TestDatabase } from './test-database.js'

const maxDatabaseConnections = 5

export const layer = Layer.unwrap(
  Effect.gen(function* () {
    const database = yield* TestDatabase
    const config = yield* env

    return httpServerLayer(
      { ...config, DATABASE_URL: database.url },
      { maxDatabaseConnections },
    ).pipe(
      Layer.provideMerge(NodeHttpServer.layerTest),
      Layer.provide(EmailTest),
      Layer.provide(Layer.succeed(References.MinimumLogLevel, 'Warn')),
    )
  }),
)
