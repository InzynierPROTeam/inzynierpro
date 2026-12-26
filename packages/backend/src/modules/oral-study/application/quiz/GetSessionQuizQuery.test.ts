import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import type { SessionQuiz } from '../../domain/quiz/SessionQuiz.js'
import type { StudySession } from '../../domain/session/StudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionQuizQuery from './GetSessionQuizQuery.js'

const { pathId, userId, sessionQuiz, storedSession } = ApplicationFixtures

describe('GetSessionQuizQuery', () => {
  const ended = storedSession({ endedAt: Option.some(StudyFixtures.openedAt) })

  const run = ({
    session = Option.some(ended),
    quiz = Option.none<SessionQuiz>(),
  }: {
    readonly session?: Option.Option<StudySession>
    readonly quiz?: Option.Option<SessionQuiz>
  } = {}) =>
    GetSessionQuizQuery.execute({ userId, pathId, sessionId: StudyFixtures.sessionId }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudySessionReader)({ find: () => Effect.succeed(session) }),
          Layer.mock(SessionQuizReader)({
            quiz: () => Effect.succeed(quiz),
            availableFormats: () => Effect.succeed(['single_choice']),
          }),
        ),
      ),
    )

  it.effect('has nothing for a session the learner does not have', () =>
    Effect.gen(function* () {
      expect(yield* run({ session: Option.none() })).toEqual(Option.none())
    }),
  )

  it.effect('offers the formats of an ended session without a quiz', () =>
    Effect.gen(function* () {
      expect(yield* run()).toEqual(
        Option.some({ quiz: Option.none(), availableFormats: ['single_choice'] }),
      )
    }),
  )

  it.effect('offers nothing while the session is open', () =>
    Effect.gen(function* () {
      expect(yield* run({ session: Option.some(storedSession()) })).toEqual(
        Option.some({ quiz: Option.none(), availableFormats: [] }),
      )
    }),
  )

  it.effect('returns the started quiz', () =>
    Effect.gen(function* () {
      expect(yield* run({ quiz: Option.some(sessionQuiz()) })).toEqual(
        Option.some({ quiz: Option.some(sessionQuiz()), availableFormats: [] }),
      )
    }),
  )
})
