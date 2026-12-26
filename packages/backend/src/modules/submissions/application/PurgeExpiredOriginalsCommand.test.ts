import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import { createdAt } from '../testing/SubmissionSamples.js'
import { RedactionRepository } from './ports/RedactionRepository.js'
import * as PurgeExpiredOriginalsCommand from './PurgeExpiredOriginalsCommand.js'

describe('PurgeExpiredOriginalsCommand', () => {
  it.effect('purges the originals expired by now', () =>
    Effect.gen(function* () {
      const purged = yield* Ref.make<ReadonlyArray<DateTime.Utc>>([])

      yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

      yield* PurgeExpiredOriginalsCommand.execute().pipe(
        Effect.provide(
          Layer.mock(RedactionRepository)({
            purgeExpired: now => Ref.update(purged, seen => [...seen, now]),
          }),
        ),
      )

      expect(yield* Ref.get(purged)).toEqual([createdAt])
    }),
  )
})
