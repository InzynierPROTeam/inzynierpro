import { createServer } from 'node:http'

import { NodeHttpServer } from '@effect/platform-node'
import { env, httpServerLayer } from '@inzpro/backend/http'
import { Effect, Layer } from 'effect'

import { processLayer } from './layers.js'

export const layer = Layer.unwrap(
  Effect.map(env, config =>
    httpServerLayer(config).pipe(
      Layer.provide(
        Layer.mergeAll(
          processLayer(config),
          NodeHttpServer.layer(createServer, { port: config.PORT }),
        ),
      ),
    ),
  ),
)
