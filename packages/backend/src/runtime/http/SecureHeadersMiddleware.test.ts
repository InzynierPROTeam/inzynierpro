import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { HttpEffect, HttpServerResponse } from 'effect/http'

import { SecureHeadersMiddleware } from './SecureHeadersMiddleware.js'

const headersOf = (response: HttpServerResponse.HttpServerResponse) =>
  Effect.gen(function* () {
    const { handler, dispose } = HttpEffect.toWebHandlerLayer(
      SecureHeadersMiddleware(Effect.succeed(response)),
      Layer.empty,
    )

    const sent = yield* Effect.promise(() => handler(new Request('http://localhost/')))

    yield* Effect.promise(dispose)

    return Object.fromEntries(sent.headers)
  })

describe('SecureHeadersMiddleware', () => {
  it.effect('forbids sniffing, framing, referrers and reading across origins', () =>
    Effect.gen(function* () {
      expect(yield* headersOf(HttpServerResponse.empty())).toEqual({
        'cross-origin-opener-policy': 'same-origin',
        'cross-origin-resource-policy': 'same-origin',
        'origin-agent-cluster': '?1',
        'referrer-policy': 'no-referrer',
        'x-content-type-options': 'nosniff',
        'x-dns-prefetch-control': 'off',
        'x-download-options': 'noopen',
        'x-frame-options': 'DENY',
        'x-permitted-cross-domain-policies': 'none',
        'x-xss-protection': '0',
      })
    }),
  )

  it.effect('keeps the headers the response already has', () =>
    Effect.gen(function* () {
      const response = HttpServerResponse.empty({ headers: { 'cache-control': 'no-store' } })

      expect(yield* headersOf(response)).toMatchObject({
        'cache-control': 'no-store',
        'x-frame-options': 'DENY',
      })
    }),
  )
})
