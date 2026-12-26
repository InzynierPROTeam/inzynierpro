import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import * as GetQuizChecksQuery from './GetQuizChecksQuery.js'

const { pathId, userId, page, quizCheck } = ApplicationFixtures

describe('GetQuizChecksQuery', () => {
  const checks = { data: [quizCheck()], meta: { hasMore: false } }

  const run = (path = ApplicationFixtures.assignedPath) =>
    GetQuizChecksQuery.execute({
      userId,
      pathId,
      sessionId: StudyFixtures.sessionId,
      page,
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          path,
          Layer.mock(SessionQuizReader)({ checks: () => Effect.succeed(checks) }),
        ),
      ),
    )

  it.effect('pages the checks of the quiz', () =>
    Effect.gen(function* () {
      expect(yield* run()).toEqual(checks)
    }),
  )

  it.effect('refuses a path without the oral part', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(run(ApplicationFixtures.unassignedPath)))._tag).toBe(
        'PathPermissionDenied',
      )
    }),
  )
})
