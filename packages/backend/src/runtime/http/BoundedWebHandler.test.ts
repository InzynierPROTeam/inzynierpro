import { describe, expect, it } from '@effect/vitest'
import { Deferred, Effect, Fiber } from 'effect'
import { HttpServerRequest, HttpServerResponse } from 'effect/http'

import * as BoundedWebHandler from './BoundedWebHandler.js'

const handled = (incoming: Request, handler: (request: Request) => Promise<Response>) =>
  BoundedWebHandler.fromBoundedWebHandler(handler).pipe(
    Effect.provideService(HttpServerRequest.HttpServerRequest, HttpServerRequest.fromWeb(incoming)),
    Effect.map(HttpServerResponse.toWeb),
  )

const echo = async (request: Request) =>
  Response.json(
    {
      url: request.url,
      method: request.method,
      header: request.headers.get('x-probe'),
      body: await request.text(),
    },
    { status: 201 },
  )

describe('fromBoundedWebHandler', () => {
  it.effect.each([
    { method: 'POST', body: 'payload', read: 'payload' },
    { method: 'GET', body: null, read: '' },
  ])('hands a $method request over and answers with its response', ({ method, body, read }) =>
    Effect.gen(function* () {
      const response = yield* handled(
        new Request('http://localhost/api/auth?code=1', {
          method,
          body,
          headers: { host: 'localhost', 'x-probe': 'kept' },
        }),
        echo,
      )

      expect(response.status).toBe(201)
      expect(yield* Effect.promise(() => response.json())).toEqual({
        url: 'http://localhost/api/auth?code=1',
        method,
        header: 'kept',
        body: read,
      })
    }),
  )

  it.effect('aborts the handler of a request that is given up', () =>
    Effect.gen(function* () {
      const started = yield* Deferred.make<AbortSignal>()

      const running = yield* Effect.forkChild(
        handled(new Request('http://localhost/api/auth'), request => {
          Deferred.doneUnsafe(started, Effect.succeed(request.signal))

          return new Promise<Response>(() => {})
        }),
      )

      const signal = yield* Deferred.await(started)

      yield* Fiber.interrupt(running)

      expect(signal.aborted).toBe(true)
    }),
  )
})
