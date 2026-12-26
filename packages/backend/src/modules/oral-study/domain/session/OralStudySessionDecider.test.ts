import { describe, expect, it } from '@effect/vitest'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option, Schema } from 'effect'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionNotFound,
} from '~backend/modules/learning/public.js'

import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { OralQuestionAlreadyAssessed, OralRevisionNotInSession } from '../OralStudySessionErrors.js'
import * as OralStudySessionDecider from './OralStudySessionDecider.js'
import { SessionEvent } from './OralStudySessionEvent.js'

const at = StudyFixtures.openedAt

const { assessed, sheetQuestion, studySession } = StudyFixtures

const assess = (position: number, selfAssessment: 'hard' | 'medium' | 'easy' = 'easy') =>
  OralStudySessionDecider.SessionCommand.Assess({
    position: SessionQuestionPosition.make(position),
    oralRevisionId: StudyFixtures.revisionIdOf(position),
    selfAssessment,
    at,
  })

const end = OralStudySessionDecider.SessionCommand.End({ at })

const ended = { endedAt: Option.some(at) }

const refusals = [
  ['a position the session lacks', studySession(), assess(9), new SessionQuestionNotFound()],
  [
    'another assessment of an assessed question',
    studySession([assessed(1)]),
    assess(1, 'hard'),
    new OralQuestionAlreadyAssessed(),
  ],
  [
    'an assessment after the session ended',
    studySession([sheetQuestion(1)], ended),
    assess(1),
    new SessionAlreadyEnded(),
  ],
  [
    'an assessment of another revision',
    studySession([sheetQuestion(1, { oralRevisionId: StudyFixtures.revisionIdOf(9) })]),
    assess(1),
    new OralRevisionNotInSession(),
  ],
  [
    'an assessment of a withdrawn question',
    studySession([sheetQuestion(1, { isWithdrawn: true })]),
    assess(1),
    new QuestionRevisionWithdrawn(),
  ],
] as const

const Question = Schema.Struct({ isAssessed: Schema.Boolean, isWithdrawn: Schema.Boolean })

describe('OralStudySessionDecider', () => {
  it.effect.each(refusals)('refuses %s', ([, session, command, error]) =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(OralStudySessionDecider.decide(session, command))

      expect(failure).toEqual(error)
    }),
  )

  it.effect('records an assessment and moves to the next open question', () =>
    Effect.gen(function* () {
      const session = studySession([
        sheetQuestion(1),
        sheetQuestion(2),
        sheetQuestion(3, { isWithdrawn: true }),
        assessed(4),
        sheetQuestion(5),
      ])

      const events = yield* OralStudySessionDecider.decide(session, assess(2, 'medium'))

      expect(events).toEqual([
        SessionEvent.QuestionAssessed({
          position: SessionQuestionPosition.make(2),
          questionId: StudyFixtures.questionIdOf(2),
          oralRevisionId: StudyFixtures.revisionIdOf(2),
          selfAssessment: 'medium',
          continueAt: SessionQuestionPosition.make(5),
          assessedAt: at,
        }),
      ])
    }),
  )

  it.effect.each([
    ['wraps to the first open question', [sheetQuestion(1), sheetQuestion(2)], 2, 1],
    ['stays when nothing is left open', [assessed(1), sheetQuestion(2)], 2, 2],
  ] as const)('%s', ([, questions, position, continueAt]) =>
    Effect.gen(function* () {
      const events = yield* OralStudySessionDecider.decide(
        studySession(questions),
        assess(position),
      )

      expect(events).toMatchObject([{ continueAt }])
    }),
  )

  it.effect('repeats the same assessment without a change, even after the end', () =>
    Effect.gen(function* () {
      const session = studySession([assessed(1)], ended)

      expect(yield* OralStudySessionDecider.decide(session, assess(1))).toEqual([])
    }),
  )

  it.effect('ends a session once', () =>
    Effect.gen(function* () {
      expect(yield* OralStudySessionDecider.decide(studySession(), end)).toEqual([
        SessionEvent.SessionEnded({ at }),
      ])
      expect(yield* OralStudySessionDecider.decide(studySession(undefined, ended), end)).toEqual([])
    }),
  )

  it.effect.prop(
    'continues at an open question whenever one remains',
    [Schema.Array(Question)],
    ([generated]) =>
      Effect.gen(function* () {
        const session = studySession([
          sheetQuestion(1),
          ...generated.slice(0, 15).map(({ isAssessed, isWithdrawn }, index) => ({
            ...(isAssessed ? assessed(index + 2) : sheetQuestion(index + 2)),
            isWithdrawn,
          })),
        ])

        const events = yield* OralStudySessionDecider.decide(session, assess(1))
        const after = events.reduce(OralStudySessionDecider.evolve, session)

        const open = after.questions.filter(
          question => Option.isNone(question.selfAssessment) && !question.isWithdrawn,
        )

        expect(open.map(question => question.position)).toEqual(
          open.length === 0 ? [] : expect.arrayContaining([after.currentPosition]),
        )
      }),
  )

  it('closes the session in the evolved state', () => {
    const after = OralStudySessionDecider.evolve(studySession(), SessionEvent.SessionEnded({ at }))

    expect(after.endedAt).toEqual(Option.some(at))
  })
})
