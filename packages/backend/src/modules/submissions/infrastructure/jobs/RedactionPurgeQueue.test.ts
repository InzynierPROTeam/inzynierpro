import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import * as RedactionPurgeQueue from './RedactionPurgeQueue.js'

describe('the schedule of redaction purges', () => {
  it.effect('offers a purge again every hour', () =>
    Effect.gen(function* () {
      const offered = yield* Ref.make<ReadonlyArray<string>>([])

      yield* Effect.forkScoped(
        RedactionPurgeQueue.schedulePurges.pipe(
          Effect.provide(
            Layer.mock(RedactionPurgeQueue.RedactionPurgeQueue)({
              name: 'redaction-purges',
              offer: (_payload, options) =>
                Ref.update(offered, ids => [...ids, options!.id!]).pipe(Effect.as(options!.id!)),
            }),
          ),
        ),
      )
      yield* TestClock.adjust('1 hours')

      expect(yield* Ref.get(offered)).toEqual(['redaction-purge-0', 'redaction-purge-1'])
    }),
  )
})
