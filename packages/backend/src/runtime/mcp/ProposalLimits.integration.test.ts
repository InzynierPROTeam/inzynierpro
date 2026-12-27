import { describe, expect, it } from '@effect/vitest'
import { RateLimiter, RateLimitExceeded } from '@inzpro/redis/rate-limiter'
import { Effect, Layer } from 'effect'
import { Digest } from 'effect/crypto'

import { ProposalLimits } from './ProposalLimits.js'
import { tooManyProposals } from './ToolBoundary.js'

const rateLimits = (exceeded: boolean) =>
  Layer.mock(RateLimiter)({
    consume: ({ limit }) =>
      exceeded
        ? Effect.fail(
            new RateLimitExceeded({ limit, retryAfterSeconds: 60, resetAtUnixSeconds: 0 }),
          )
        : Effect.succeed({ limit, remaining: limit - 1, resetAtUnixSeconds: 0 }),
  })

const take = (exceeded: boolean) =>
  ProposalLimits.use(limits => limits.take('account-1')).pipe(
    Effect.provide(
      ProposalLimits.layer.pipe(
        Layer.provide(Layer.merge(rateLimits(exceeded), Digest.layerWebCrypto)),
      ),
    ),
  )

describe('ProposalLimits', () => {
  it.effect('lets an account propose within the limit', () =>
    Effect.gen(function* () {
      expect(yield* take(false)).toBeUndefined()
    }),
  )

  it.effect('refuses a proposal beyond the limit', () =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(take(true))

      expect(refused).toMatchObject({ message: tooManyProposals })
    }),
  )
})
