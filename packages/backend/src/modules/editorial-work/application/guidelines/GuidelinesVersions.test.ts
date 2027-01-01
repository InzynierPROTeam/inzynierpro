import { describe, expect, it } from '@effect/vitest'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Effect, Layer } from 'effect'

import { guidelinesVersion } from '../../testing/GuidelinesSamples.js'
import { GuidelinesReader } from '../ports/GuidelinesReader.js'
import { GuidelinesVersions } from './GuidelinesVersions.js'

const reader = Layer.mock(GuidelinesReader)({
  find: ({ number }) =>
    number === 1 ? Effect.succeedSome(guidelinesVersion(1, 'Zasady.')) : Effect.succeedNone,
})

describe('GuidelinesVersions', () => {
  it.effect('knows which versions were saved', () =>
    Effect.gen(function* () {
      const guidelinesVersions = yield* GuidelinesVersions

      expect(
        yield* guidelinesVersions.exists({
          kind: 'general',
          number: GuidelinesVersionNumber.make(1),
        }),
      ).toBe(true)
      expect(
        yield* guidelinesVersions.exists({
          kind: 'general',
          number: GuidelinesVersionNumber.make(2),
        }),
      ).toBe(false)
    }).pipe(Effect.provide(GuidelinesVersions.layer.pipe(Layer.provide(reader)))),
  )
})
