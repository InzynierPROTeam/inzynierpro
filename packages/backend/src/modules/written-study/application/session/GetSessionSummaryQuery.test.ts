import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import type { StudySession } from '../../domain/session/StudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionSummaryQuery from './GetSessionSummaryQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionSummaryQuery', () => {
  const counts = {
    correct: ApplicationFixtures.count(2),
    incorrect: ApplicationFixtures.count(1),
    assisted: ApplicationFixtures.count(0),
  }

  const run = (session: StudySession) =>
    GetSessionSummaryQuery.execute({ userId, pathId, sessionId: StudyFixtures.sessionId }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudySessionReader)({
            find: () => Effect.succeedSome(session),
            resultCounts: () => Effect.succeed(counts),
          }),
        ),
      ),
    )

  it.effect('sums up an ended session', () =>
    Effect.gen(function* () {
      const session = ApplicationFixtures.storedSession({
        endedAt: Option.some(StudyFixtures.openedAt),
      })

      expect(yield* run(session)).toEqual(Option.some({ session, result: counts }))
    }),
  )

  it.effect('has no summary while the session is open', () =>
    Effect.gen(function* () {
      expect(yield* run(ApplicationFixtures.storedSession())).toEqual(Option.none())
    }),
  )
})
