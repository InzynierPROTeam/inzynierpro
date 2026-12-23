import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import * as GetMockExamAttemptQuery from './GetMockExamAttemptQuery.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const read = GetMockExamAttemptQuery.execute(AttemptFixtures.attemptKey)

describe('GetMockExamAttemptQuery', () => {
  it.effect('shows the attempt behind the key', () =>
    Effect.gen(function* () {
      const view = yield* read

      expect(Option.map(view, ({ attempt }) => attempt)).toEqual(
        Option.some(AttemptFixtures.finished),
      )
    }).pipe(
      Effect.provide(
        Layer.merge(
          LearnerPathFixtures.assignedPath(),
          Layer.mock(MockExamAttemptReader)({
            details: () => Effect.succeedSome(AttemptFixtures.detailsOf(AttemptFixtures.finished)),
          }),
        ),
      ),
    ),
  )

  it.effect('reads nothing for a learner without access to the path', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(read)).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.merge(LearnerPathFixtures.unassignedPath, Layer.mock(MockExamAttemptReader)({})),
      ),
    ),
  )
})
