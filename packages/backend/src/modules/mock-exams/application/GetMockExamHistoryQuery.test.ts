import { describe, expect, it } from '@effect/vitest'
import { Cursor, PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import * as GetMockExamHistoryQuery from './GetMockExamHistoryQuery.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const { userId, pathId } = AttemptFixtures.attemptKey

const request = { limit: PageLimit.make(2), cursor: Cursor.make('after') }

const history = GetMockExamHistoryQuery.execute({ userId, pathId, page: request })

const page = {
  data: [AttemptFixtures.summaryOf(AttemptFixtures.finished)],
  meta: { hasMore: false },
}

describe('GetMockExamHistoryQuery', () => {
  it.effect('gives the requested page of the path', () =>
    Effect.gen(function* () {
      expect(yield* history).toEqual(page)
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.assignedPath(),
          Layer.mock(MockExamAttemptReader)({
            history: (learner, path, asked) =>
              learner === userId && path === pathId && asked === request
                ? Effect.succeed(page)
                : Effect.die(new Error('Another page was asked for')),
          }),
        ),
      ),
    ),
  )

  it.effect('lists nothing for a learner without access to the path', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(history)).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.merge(LearnerPathFixtures.unassignedPath, Layer.mock(MockExamAttemptReader)({})),
      ),
    ),
  )
})
