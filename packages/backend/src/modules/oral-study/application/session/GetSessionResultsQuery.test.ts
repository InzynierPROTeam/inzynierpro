import { describe, expect, it } from '@effect/vitest'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import type { StudySession } from '../../domain/session/StudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionResultsQuery from './GetSessionResultsQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionResultsQuery', () => {
  const input = {
    userId,
    pathId,
    sessionId: StudyFixtures.sessionId,
    page: ApplicationFixtures.page,
  }

  const result = {
    position: SessionQuestionPosition.make(1),
    selfAssessment: Option.none(),
    isWithdrawn: false,
  }

  const run = (found: Option.Option<StudySession>) =>
    GetSessionResultsQuery.execute(input).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudySessionReader)({
            find: () => Effect.succeed(found),
            results: () => Effect.succeed({ data: [result], meta: { hasMore: false } }),
          }),
        ),
      ),
    )

  it.effect('lists the results of an ended session', () =>
    Effect.gen(function* () {
      expect(
        (yield* run(
          Option.some(
            ApplicationFixtures.storedSession({ endedAt: Option.some(StudyFixtures.openedAt) }),
          ),
        )).data,
      ).toEqual([result])
    }),
  )

  const hidden: ReadonlyArray<{ name: string; found: Option.Option<StudySession> }> = [
    { name: 'an open session', found: Option.some(ApplicationFixtures.storedSession()) },
    { name: 'a session the learner does not have', found: Option.none() },
  ]

  it.effect.each(hidden)('reveals nothing for $name', ({ found }) =>
    Effect.gen(function* () {
      expect((yield* run(found)).data).toEqual([])
    }),
  )
})
