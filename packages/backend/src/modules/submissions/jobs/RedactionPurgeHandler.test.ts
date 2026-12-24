import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Ref } from 'effect'

import { RedactionRepository } from '../application/ports/RedactionRepository.js'
import * as RedactionPurgeHandler from './RedactionPurgeHandler.js'

describe('RedactionPurgeHandler', () => {
  it.effect('purges the expired originals', () =>
    Effect.gen(function* () {
      const purges = yield* Ref.make(0)

      yield* RedactionPurgeHandler.handle().pipe(
        Effect.provide(
          Layer.mock(RedactionRepository)({
            purgeExpired: () => Ref.update(purges, count => count + 1),
          }),
        ),
      )

      expect(yield* Ref.get(purges)).toBe(1)
    }),
  )
})
