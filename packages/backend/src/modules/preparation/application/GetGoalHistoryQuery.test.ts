import { describe, expect, it } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as GetGoalHistoryQuery from './GetGoalHistoryQuery.js'
import { PathReader } from './ports/PathReader.js'

const history = { data: [LearnerFixtures.learnerPath.goal], meta: { hasMore: false } }

const query = GetGoalHistoryQuery.execute({
  userId: LearnerFixtures.userId,
  pathId: LearnerFixtures.pathId,
  page: { limit: PageLimit.make(10) },
})

const reader = Layer.mock(PathReader)({ goalHistory: () => Effect.succeed(history) })

describe('GetGoalHistoryQuery', () => {
  it.effect('lists the goals of an open path', () =>
    Effect.gen(function* () {
      expect(yield* query).toEqual(history)
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.openPath(makeJournal()), reader))),
  )

  it.effect('refuses a path the learner cannot open', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(query)).toEqual(new PathPermissionDenied())
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.deniedPath, reader))),
  )
})
