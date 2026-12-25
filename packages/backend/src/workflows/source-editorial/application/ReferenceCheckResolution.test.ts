import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import {
  checkOf,
  documentId,
  firstAddress,
  fragmentAt,
  secondAddress,
  type SourceEditorialState,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import { canResolveReferenceCheck } from './ReferenceCheckResolution.js'

const changed = [fragmentAt(firstAddress)]

const cases: ReadonlyArray<readonly [string, SourceEditorialState, boolean, boolean]> = [
  ['the saved units are still the cited changes', {}, true, true],
  ['the question has a newer revision', { isRevisionCurrent: false }, true, false],
  ['the new edition is not published', {}, false, false],
  ['the edition now changes another cited unit', { cited: [secondAddress] }, true, false],
  ['nothing cited changes any more', { cited: [] }, true, false],
]

describe('ReferenceCheckResolution', () => {
  it.effect.each(cases)('when %s', ([, state, published, resolvable]) => {
    const { layer } = sourceEditorialStubs(state)

    return Effect.gen(function* () {
      expect(
        yield* canResolveReferenceCheck(checkOf(), {
          documentId,
          published,
          fragments: [...changed, fragmentAt(secondAddress)],
        }),
      ).toBe(resolvable)
    }).pipe(Effect.provide(layer))
  })
})
