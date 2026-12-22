import { expect } from '@effect/vitest'
import { httpStatus } from '@inzpro/api-contracts/utils/http-status'
import { bytesPerMebibyte } from '@inzpro/domain/common/bytes'
import { Effect } from 'effect'
import { HttpBody, HttpClient } from 'effect/http'
import { integration } from '~backend/testing/SharedApi.js'

const overLimit = 'a'.repeat(3 * bytesPerMebibyte)

const oversized = (body: Readonly<Record<string, string>>) =>
  HttpBody.text(JSON.stringify({ ...body, padding: overLimit }), 'application/json')

integration('the size of a request body', it => {
  it.effect('rejects a body over the limit with the contract error', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient

      const response = yield* httpClient.post('/api/v1/admin/bootstrap', { body: oversized({}) })

      expect(response.status).toBe(httpStatus.payloadTooLarge)
      expect(response.headers['cache-control']).toBe('no-store')
      expect(yield* response.json).toMatchObject({ type: 'payload_too_large' })
    }),
  )

  it.effect('applies the same limit to the authentication routes', () =>
    Effect.gen(function* () {
      const httpClient = yield* HttpClient.HttpClient

      const response = yield* httpClient.post('/api/v1/auth/email-otp/send-verification-otp', {
        headers: { origin: 'http://localhost:8001' },
        body: oversized({ email: 'limit@example.com', type: 'sign-in' }),
      })

      expect(response.status).toBe(httpStatus.payloadTooLarge)
    }),
  )
})
