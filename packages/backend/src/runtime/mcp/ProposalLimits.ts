import type { RateLimiter } from '@inzpro/redis/rate-limiter'
import { Context, Effect, Layer } from 'effect'
import type { Digest } from 'effect/crypto'
import { mcpWritePolicy, takeRateLimit } from '~backend/runtime/http/RateLimit.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { refuse, tooManyProposals, type ToolRefused } from './ToolBoundary.js'

export class ProposalLimits extends Context.Service<
  ProposalLimits,
  {
    readonly take: (userId: string) => Effect.Effect<void, ToolRefused | InfrastructureError>
  }
>()('backend/runtime/mcp/ProposalLimits') {
  static readonly layer = Layer.effect(
    ProposalLimits,
    Effect.gen(function* () {
      const services = yield* Effect.context<RateLimiter | Digest.Digest>()

      return ProposalLimits.of({
        take: Effect.fn('Mcp.ProposalLimits.take')(
          function* (userId) {
            yield* takeRateLimit(mcpWritePolicy, 'user', userId)
          },
          Effect.catchTag('RateLimitExceeded', () => refuse(tooManyProposals)),
          Effect.provideContext(services),
        ),
      })
    }),
  )
}
