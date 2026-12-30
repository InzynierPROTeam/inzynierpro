import { describe, expect, it } from '@effect/vitest'
import {
  InternalServerError,
  InvalidRequest,
  PayloadTooLarge,
  RouteNotFound,
} from '@inzpro/api-contracts/utils/api-error'
import { Effect, Exit, Schema } from 'effect'
import { HttpServerError, HttpServerRequest, HttpServerResponse } from 'effect/http'

import { ApiErrorMiddleware } from './ApiErrorMiddleware.js'

const request = HttpServerRequest.fromWeb(new Request('http://localhost/api'))

const rejected = (reason: HttpServerError.HttpServerError['reason']) =>
  Effect.fail(new HttpServerError.HttpServerError({ reason }))

const malformed = rejected(
  new HttpServerError.RequestParseError({ request, description: 'private detail' }),
)

const tooLarge = rejected(
  new HttpServerError.RequestParseError({
    request,
    reason: 'BodyTooLarge',
    description: 'private detail',
  }),
)

const unknownRoute = rejected(new HttpServerError.RouteNotFound({ request }))

const sent = (
  failing: Effect.Effect<HttpServerResponse.HttpServerResponse, HttpServerError.HttpServerError>,
) =>
  Effect.gen(function* () {
    const response = HttpServerResponse.toWeb(yield* ApiErrorMiddleware(failing))

    return {
      status: response.status,
      cache: response.headers.get('cache-control'),
      body: yield* Effect.promise<unknown>(() => response.json()),
    }
  })

const encoded = Schema.encodeSync(
  Schema.Union([InvalidRequest, RouteNotFound, PayloadTooLarge, InternalServerError]),
)

describe('ApiErrorMiddleware', () => {
  it.effect.each([
    { from: 'a malformed request', failing: malformed, status: 400, error: new InvalidRequest() },
    { from: 'an unknown route', failing: unknownRoute, status: 404, error: new RouteNotFound() },
    { from: 'a large body', failing: tooLarge, status: 413, error: new PayloadTooLarge() },
    {
      from: 'a defect',
      failing: Effect.die(new Error('private detail')),
      status: 500,
      error: new InternalServerError(),
    },
  ])('answers $from with a $status that reveals nothing else', ({ failing, status, error }) =>
    Effect.gen(function* () {
      expect(yield* sent(failing)).toEqual({ status, cache: 'no-store', body: encoded(error) })
    }),
  )

  it.effect('lets an interrupted request stay interrupted', () =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(ApiErrorMiddleware(Effect.interrupt))

      expect(Exit.hasInterrupts(exit)).toBe(true)
    }),
  )
})
