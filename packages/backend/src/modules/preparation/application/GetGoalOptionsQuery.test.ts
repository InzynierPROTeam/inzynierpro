import { describe, expect, it } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as GetGoalOptionsQuery from './GetGoalOptionsQuery.js'

const query = GetGoalOptionsQuery.execute({
  userId: LearnerFixtures.userId,
  pathId: LearnerFixtures.pathId,
  page: { limit: PageLimit.make(10) },
})

const empty = { data: [], meta: { hasMore: false } }

const calendar = Layer.mock(ExamCalendar)({
  sessionsForPath: (path, accessScope) =>
    path === LearnerFixtures.pathId && accessScope === 'written'
      ? Effect.succeed(empty)
      : Effect.die(accessScope),
})

describe('GetGoalOptionsQuery', () => {
  it.effect('offers the sessions for the scope of the path', () =>
    Effect.gen(function* () {
      expect(yield* query).toEqual(empty)
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.openPath(makeJournal()), calendar))),
  )

  it.effect('refuses a path the learner cannot open', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(query)).toEqual(new PathPermissionDenied())
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.deniedPath, calendar))),
  )
})
