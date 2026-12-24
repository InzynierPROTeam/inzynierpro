import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { PathReader } from './ports/PathReader.js'
import { PreparationAccess } from './PreparationAccess.js'

const assigned = (found: Option.Option<typeof LearnerFixtures.learnerPath>) =>
  PreparationAccess.layer.pipe(
    Layer.provide(Layer.mock(PathReader)({ find: () => Effect.succeed(found) })),
  )

const require = (part: 'written' | 'oral') =>
  PreparationAccess.use(access =>
    access.require(LearnerFixtures.userId, LearnerFixtures.pathId, { part }),
  )

describe('PreparationAccess', () => {
  it.effect('opens an assigned part', () =>
    Effect.gen(function* () {
      expect(yield* require('written')).toEqual(LearnerFixtures.learnerPath)
    }).pipe(Effect.provide(assigned(Option.some(LearnerFixtures.learnerPath)))),
  )

  it.effect.each([
    { refused: 'a path that is not assigned', found: Option.none(), part: 'written' as const },
    {
      refused: 'a part outside the scope',
      found: Option.some(LearnerFixtures.learnerPath),
      part: 'oral' as const,
    },
  ])('refuses $refused with the same error', ({ found, part }) =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(require(part))).toEqual(new PathPermissionDenied())
    }).pipe(Effect.provide(assigned(found))),
  )
})
