import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import * as CandidateExpiryQueue from './CandidateExpiryQueue.js'

describe('the schedule of candidate expiries', () => {
  it.effect('offers an expiry again every hour', () =>
    Effect.gen(function* () {
      const offered = yield* Ref.make<ReadonlyArray<string>>([])

      yield* Effect.forkScoped(
        CandidateExpiryQueue.scheduleExpiries.pipe(
          Effect.provide(
            Layer.mock(CandidateExpiryQueue.CandidateExpiryQueue)({
              name: 'candidate-expiries',
              offer: (_payload, options) =>
                Ref.update(offered, ids => [...ids, options!.id!]).pipe(Effect.as(options!.id!)),
            }),
          ),
        ),
      )
      yield* TestClock.adjust('1 hours')

      expect(yield* Ref.get(offered)).toEqual(['candidate-expiry-0', 'candidate-expiry-1'])
    }),
  )
})
