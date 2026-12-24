import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { LearnerPaths } from './LearnerPaths.js'
import { PathReader } from './ports/PathReader.js'

const learner = { userId: LearnerFixtures.userId, accessScope: 'written' as const }

const layer = LearnerPaths.layer.pipe(
  Layer.provide(
    Layer.mock(PathReader)({
      active: () => Effect.succeed([LearnerFixtures.learnerPath]),
      activeLearners: (path, after, limit) =>
        Effect.succeed(
          path === LearnerFixtures.pathId && Option.isNone(after) && limit === 2 ? [learner] : [],
        ),
    }),
  ),
)

describe('LearnerPaths', () => {
  it.effect('lists the active paths of a learner and the learners of a path', () =>
    Effect.gen(function* () {
      const learnerPaths = yield* LearnerPaths

      expect(yield* learnerPaths.active(LearnerFixtures.userId)).toEqual([
        LearnerFixtures.learnerPath,
      ])
      expect(yield* learnerPaths.activeLearners(LearnerFixtures.pathId, Option.none(), 2)).toEqual([
        learner,
      ])
    }).pipe(Effect.provide(layer)),
  )
})
