import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import * as GetLatestMockExamAttemptQuery from './GetLatestMockExamAttemptQuery.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const { userId, pathId, attemptId } = AttemptFixtures.attemptKey

const latest = GetLatestMockExamAttemptQuery.execute({ userId, pathId })

describe('GetLatestMockExamAttemptQuery', () => {
  it.effect('shows the attempt started last', () =>
    Effect.gen(function* () {
      const view = yield* latest

      expect(Option.map(view, ({ attempt }) => attempt.id)).toEqual(Option.some(attemptId))
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.assignedPath(),
          Layer.mock(MockExamAttemptReader)({
            latestId: () => Effect.succeedSome(attemptId),
            details: () =>
              Effect.succeedSome(AttemptFixtures.detailsOf(AttemptFixtures.inProgress)),
          }),
        ),
      ),
    ),
  )

  it.effect('gives nothing before the first attempt', () =>
    Effect.gen(function* () {
      expect(yield* latest).toEqual(Option.none())
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.assignedPath(),
          Layer.mock(MockExamAttemptReader)({ latestId: () => Effect.succeedNone }),
        ),
      ),
    ),
  )

  it.effect('reads nothing for a learner without access to the path', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(latest)).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.merge(LearnerPathFixtures.unassignedPath, Layer.mock(MockExamAttemptReader)({})),
      ),
    ),
  )
})
