import { describe, expect, it } from '@effect/vitest'
import {
  explanationAssistanceKind,
  noteAssistanceKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option, Schema } from 'effect'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionNotFound,
} from '~backend/modules/learning/public.js'

import * as StudyFixtures from '../../testing/StudyFixtures.js'
import type { WrittenStudySession } from './WrittenStudySession.js'
import * as WrittenStudySessionDecider from './WrittenStudySessionDecider.js'
import { AnswerNotInQuestion, QuestionAlreadyAnswered } from './WrittenStudySessionErrors.js'
import { SessionEvent } from './WrittenStudySessionEvent.js'

const at = StudyFixtures.openedAt

const { answered, sheetQuestion, studySession } = StudyFixtures

const answer = (position: number, answerId = StudyFixtures.correctAnswerIdOf(position)) =>
  WrittenStudySessionDecider.SessionCommand.Answer({
    position: SessionQuestionPosition.make(position),
    questionRevisionId: StudyFixtures.revisionIdOf(position),
    answerId,
    at,
  })

const open = (position: number, kind: 'explanation' | 'note') =>
  WrittenStudySessionDecider.SessionCommand.OpenAssistance({
    position: SessionQuestionPosition.make(position),
    kind,
    at,
  })

const end = WrittenStudySessionDecider.SessionCommand.End({ at })

const ended = { endedAt: Option.some(at) }

const refusals = [
  ['a position the session lacks', studySession(), answer(9), new SessionQuestionNotFound()],
  [
    'a different answer to an answered question',
    studySession([answered(1)]),
    answer(1, StudyFixtures.wrongAnswerIdOf(1)),
    new QuestionAlreadyAnswered(),
  ],
  [
    'an answer after the session ended',
    studySession([sheetQuestion(1)], ended),
    answer(1),
    new SessionAlreadyEnded(),
  ],
  [
    'an option of another question',
    studySession(),
    answer(1, StudyFixtures.correctAnswerIdOf(2)),
    new AnswerNotInQuestion(),
  ],
  [
    'an answer to another revision',
    studySession([sheetQuestion(1, { questionRevisionId: StudyFixtures.revisionIdOf(9) })]),
    answer(1),
    new AnswerNotInQuestion(),
  ],
  [
    'an answer to a withdrawn question',
    studySession([sheetQuestion(1, { isWithdrawn: true })]),
    answer(1),
    new QuestionRevisionWithdrawn(),
  ],
] as const

const openings = [
  ['the explanation of an open question', sheetQuestion(1), explanationAssistanceKind, {}, 1],
  ['a saved note', sheetQuestion(1, { hasNote: true }), noteAssistanceKind, {}, 1],
  ['an empty note', sheetQuestion(1), noteAssistanceKind, {}, 0],
  [
    'the explanation again',
    sheetQuestion(1, { explanationOpenedAt: Option.some(at) }),
    explanationAssistanceKind,
    {},
    0,
  ],
  [
    'the note again',
    sheetQuestion(1, { hasNote: true, noteOpenedAt: Option.some(at) }),
    noteAssistanceKind,
    {},
    0,
  ],
  ['help after answering', answered(1), explanationAssistanceKind, {}, 0],
  ['help in an ended session', sheetQuestion(1), explanationAssistanceKind, ended, 0],
  [
    'help on a withdrawn question',
    sheetQuestion(1, { isWithdrawn: true }),
    explanationAssistanceKind,
    {},
    0,
  ],
] as const

const Question = Schema.Struct({ isAnswered: Schema.Boolean, isWithdrawn: Schema.Boolean })

const sessionOf = (questions: ReadonlyArray<typeof Question.Type>): WrittenStudySession =>
  studySession(
    questions
      .slice(0, 20)
      .map(({ isAnswered, isWithdrawn }, index) =>
        isAnswered ? answered(index + 1) : sheetQuestion(index + 1, { isWithdrawn }),
      ),
  )

describe('WrittenStudySessionDecider', () => {
  it.effect.each(refusals)('refuses %s', ([, session, command, error]) =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(WrittenStudySessionDecider.decide(session, command))

      expect(refused).toEqual(error)
    }),
  )

  it.effect('records the answer with its correctness and continue point', () =>
    Effect.gen(function* () {
      const events = yield* WrittenStudySessionDecider.decide(studySession(), answer(1))

      expect(events).toEqual([
        SessionEvent.QuestionAnswered({
          position: SessionQuestionPosition.make(1),
          questionId: StudyFixtures.questionIdOf(1),
          questionRevisionId: StudyFixtures.revisionIdOf(1),
          answer: {
            answerId: StudyFixtures.correctAnswerIdOf(1),
            isCorrect: true,
            isAssisted: false,
          },
          assistance: 'none',
          continueAt: SessionQuestionPosition.make(2),
          answeredAt: at,
        }),
      ])
    }),
  )

  it.effect('says nothing new when the stored answer is sent again, even after the end', () =>
    Effect.gen(function* () {
      const events = yield* WrittenStudySessionDecider.decide(
        studySession([answered(1)], ended),
        answer(1),
      )

      expect(events).toEqual([])
    }),
  )

  it.effect.each([
    ['skips a withdrawn question', [sheetQuestion(2, { isWithdrawn: true }), sheetQuestion(3)], 3],
    ['goes back to the first open question', [answered(2), sheetQuestion(3)], 3],
    ['stays when nothing is left', [answered(2), answered(3)], 1],
  ] as const)('%s when choosing where to continue', ([, rest, continueAt]) =>
    Effect.gen(function* () {
      const events = yield* WrittenStudySessionDecider.decide(
        studySession([sheetQuestion(1), ...rest]),
        answer(1),
      )

      expect(events).toMatchObject([{ continueAt }])
    }),
  )

  it.effect.each(openings)(
    'records %s only when it can still mark the answer',
    ([, question, kind, changes, recorded]) =>
      Effect.gen(function* () {
        const events = yield* WrittenStudySessionDecider.decide(
          studySession([question], changes),
          open(1, kind),
        )

        expect(events).toHaveLength(recorded)
      }),
  )

  it.effect('ends a session once', () =>
    Effect.gen(function* () {
      const session = studySession()
      const events = yield* WrittenStudySessionDecider.decide(session, end)
      const after = events.reduce(WrittenStudySessionDecider.evolve, session)

      expect(events).toEqual([SessionEvent.SessionEnded({ at })])
      expect(yield* WrittenStudySessionDecider.decide(after, end)).toEqual([])
    }),
  )

  it.effect('marks an answer after the explanation as assisted', () =>
    Effect.gen(function* () {
      const session = studySession()

      const opened = (yield* WrittenStudySessionDecider.decide(
        session,
        open(1, explanationAssistanceKind),
      )).reduce(WrittenStudySessionDecider.evolve, session)

      expect(yield* WrittenStudySessionDecider.decide(opened, answer(1))).toMatchObject([
        { assistance: 'explanation', answer: { isAssisted: true } },
      ])
    }),
  )

  it.effect.prop(
    'continues only at an open question and repeating the answer changes nothing',
    [Schema.NonEmptyArray(Question)],
    ([questions]) =>
      Effect.gen(function* () {
        const session = sessionOf([{ isAnswered: false, isWithdrawn: false }, ...questions])
        const events = yield* WrittenStudySessionDecider.decide(session, answer(1))
        const after = events.reduce(WrittenStudySessionDecider.evolve, session)

        const next = after.questions.find(question => question.position === after.currentPosition)

        const hasOpen = after.questions.some(
          question => Option.isNone(question.answer) && !question.isWithdrawn,
        )

        expect(Option.isNone(next!.answer) && !next!.isWithdrawn).toBe(hasOpen)
        expect(yield* WrittenStudySessionDecider.decide(after, answer(1))).toEqual([])
      }),
  )
})
