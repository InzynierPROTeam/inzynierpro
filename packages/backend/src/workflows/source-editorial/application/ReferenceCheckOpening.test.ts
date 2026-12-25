import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { ReferenceChecks } from '~backend/modules/editorial-work/public.js'
import { EditionComparisons } from '~backend/modules/sources/public.js'

import {
  actorId,
  editions,
  fragmentAt,
  firstAddress,
  secondAddress,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import { openReferenceChecks } from './ReferenceCheckOpening.js'

describe('ReferenceCheckOpening', () => {
  it.effect('registers checks for what the comparison found', () => {
    const { entries, layer } = sourceEditorialStubs({
      changed: [fragmentAt(firstAddress), fragmentAt(secondAddress)],
    })

    return Effect.gen(function* () {
      yield* openReferenceChecks(
        yield* EditionComparisons,
        yield* ReferenceChecks,
        actorId,
        editions,
      )

      expect(entries).toEqual(['compare', 'register 2'])
    }).pipe(Effect.provide(layer))
  })
})
