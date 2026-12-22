import { NodeHttpServer } from '@effect/platform-node'
import { Effect, Layer, References } from 'effect'
import { httpServerLayer } from '~backend/http.js'
import { env } from '~backend/runtime/config/Environment.js'
import { EmailTest } from '~backend/runtime/email/EmailDelivery.js'

import { TestDatabase } from './TestDatabase.js'

const testPoolSize = 5

export const layer = Layer.unwrap(
  Effect.gen(function* () {
    const testDatabase = yield* TestDatabase
    const config = yield* env

    return httpServerLayer({
      ...config,
      DATABASE_URL: testDatabase.url,
      DATABASE_POOL_SIZE: testPoolSize,
      AUTH_DATABASE_POOL_SIZE: testPoolSize,
    }).pipe(
      Layer.provideMerge(NodeHttpServer.layerTest),
      Layer.provide(EmailTest),
      Layer.provide(Layer.succeed(References.MinimumLogLevel, 'Warn')),
    )
  }),
)
