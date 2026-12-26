import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { KnowledgeCheckCandidate, SessionQuiz } from '../../domain/quiz/SessionQuiz.js'
import type { OralStudySession } from '../../domain/session/OralStudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import { SessionQuizRepository } from '../ports/SessionQuizRepository.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as StartSessionQuizCommand from './StartSessionQuizCommand.js'

const { pathId, userId, knowledgeCheck, sessionQuiz } = ApplicationFixtures

describe('StartSessionQuizCommand', () => {
  const ended = StudyFixtures.studySession(undefined, {
    endedAt: Option.some(StudyFixtures.openedAt),
  })

  const run = ({
    session = Option.some(ended),
    existing = Option.none<SessionQuiz>(),
    candidates = [knowledgeCheck(1), knowledgeCheck(1, 1), knowledgeCheck(2)],
  }: {
    readonly session?: Option.Option<OralStudySession>
    readonly existing?: Option.Option<SessionQuiz>
    readonly candidates?: ReadonlyArray<KnowledgeCheckCandidate>
  } = {}) => {
    const journal = makeJournal()
    let stored = existing

    const layers = Layer.mergeAll(
      ApplicationFixtures.assignedPath,
      ApplicationFixtures.lockingLearner(journal),
      Layer.mock(StudySessionRepository)({ find: () => Effect.succeed(session) }),
      Layer.mock(SessionQuizReader)({
        quiz: () => Effect.sync(() => stored),
        candidates: () => Effect.succeed(candidates),
      }),
      Layer.mock(SessionQuizRepository)({
        create: ({ checks }) =>
          Effect.suspend(() => {
            stored = Option.some(sessionQuiz())

            return journal.note(`create quiz of ${checks.length}`)
          }),
      }),
    )

    const command = StartSessionQuizCommand.execute({
      userId,
      pathId,
      sessionId: StudyFixtures.sessionId,
      formats: ['single_choice'],
    }).pipe(Effect.provide(layers))

    return { journal, command }
  }

  it.effect('draws the checks of an ended session and stores the quiz', () =>
    Effect.gen(function* () {
      const { journal, command } = run()

      expect(yield* command).toEqual(sessionQuiz())
      expect(journal.entries).toEqual(['begin', 'lock user', 'create quiz of 3', 'commit'])
    }),
  )

  it.effect('returns the quiz the session already has', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ existing: Option.some(sessionQuiz()) })

      expect(yield* command).toEqual(sessionQuiz())
      expect(journal.entries).toEqual(['begin', 'lock user', 'commit'])
    }),
  )

  it.effect.each([
    {
      name: 'a session the learner does not have',
      tag: 'StudySessionNotFound',
      changes: { session: Option.none<OralStudySession>() },
    },
    {
      name: 'a quiz with a format the client cannot show',
      tag: 'QuizFormatNotSupported',
      changes: { existing: Option.some(sessionQuiz({ formats: ['true_false'] })) },
    },
    {
      name: 'a session still open',
      tag: 'QuizNotOffered',
      changes: { session: Option.some(StudyFixtures.studySession()) },
    },
    {
      name: 'a session with nothing to check',
      tag: 'QuizNotOffered',
      changes: { candidates: [] },
    },
  ])('refuses $name and writes nothing', ({ tag, changes }) =>
    Effect.gen(function* () {
      const { journal, command } = run(changes)

      expect((yield* Effect.flip(command))._tag).toBe(tag)
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )
})
