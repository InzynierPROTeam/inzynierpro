import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { failedCall, reportInfrastructureFailure } from './ToolBoundary.js'

describe('ToolBoundary', () => {
  it.effect('tells the agent that the call failed without naming the cause', () =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(
        reportInfrastructureFailure(
          new InfrastructureError({ service: 'GuidelinesReader', cause: 'password=secret' }),
        ),
      )

      expect(refused.message).toBe(failedCall)
    }),
  )
})
