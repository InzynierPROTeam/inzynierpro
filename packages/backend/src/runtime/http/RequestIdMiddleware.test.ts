import { describe, expect, it } from '@effect/vitest'
import { Effect, Logger, References } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { HttpServerResponse } from 'effect/http'

import { RequestIdMiddleware } from './RequestIdMiddleware.js'

const answered = Effect.gen(function* () {
  const logged: Array<unknown> = []

  const response = yield* RequestIdMiddleware(
    Effect.log('handling').pipe(Effect.as(HttpServerResponse.empty())),
  ).pipe(
    Effect.provide(
      Logger.layer([
        Logger.make(({ fiber }) => {
          logged.push(fiber.getRef(References.CurrentLogAnnotations).traceId)
        }),
      ]),
    ),
  )

  return { id: response.headers['x-request-id'], logged }
}).pipe(Effect.provide(SecureRandom.layerWebCrypto))

describe('RequestIdMiddleware', () => {
  it.effect('names the request after its trace, in the response and in its logs', () =>
    Effect.gen(function* () {
      const span = yield* Effect.currentSpan
      const { id, logged } = yield* answered

      expect(id).toBe(span.traceId)
      expect(logged).toEqual([span.traceId])
    }).pipe(Effect.withSpan('request')),
  )

  it.effect('gives an untraced request an identifier of its own', () =>
    Effect.gen(function* () {
      const first = yield* answered
      const second = yield* answered

      expect(first.id).toMatch(/^[0-9a-f]{32}$/)
      expect(second.id).not.toBe(first.id)
      expect(first.logged).toEqual([first.id])
    }),
  )
})
