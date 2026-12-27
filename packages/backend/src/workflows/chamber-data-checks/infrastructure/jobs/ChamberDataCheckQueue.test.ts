import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import * as ChamberDataCheckQueue from './ChamberDataCheckQueue.js'

describe('the schedule of chamber data checks', () => {
  it.effect('names one check for each Warsaw day', () =>
    Effect.gen(function* () {
      const offered = yield* Ref.make<ReadonlySet<string>>(new Set())

      yield* Effect.forkScoped(
        ChamberDataCheckQueue.scheduleChecks.pipe(
          Effect.provide(
            Layer.mock(ChamberDataCheckQueue.ChamberDataCheckQueue)({
              name: 'chamber-data-checks',
              offer: (_payload, options) =>
                Ref.update(offered, ids => new Set([...ids, options!.id!])).pipe(
                  Effect.as(options!.id!),
                ),
            }),
          ),
        ),
      )
      yield* TestClock.adjust('25 hours')

      expect([...(yield* Ref.get(offered))]).toEqual([
        'chamber-data-check-1970-01-01',
        'chamber-data-check-1970-01-02',
      ])
    }),
  )
})
