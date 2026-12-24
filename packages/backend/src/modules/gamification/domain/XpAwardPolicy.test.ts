import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { badgeRewards } from '@inzpro/domain/modules/learning-xp/badge'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Option, Schema } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'

import { AnswerFact, type LearningActivity } from './LearningActivity.js'
import * as XpAwardPolicy from './XpAwardPolicy.js'

const uuid = (last: number) => `0190a000-0000-7000-8000-00000000000${last}`

const questionId = WrittenQuestionId.make(uuid(1))
const oralQuestionId = OralQuestionId.make(uuid(2))
const quizId = OralSessionQuizId.make(uuid(3))
const attemptId = MockExamAttemptId.make(uuid(4))
const pathId = QualificationPathId.make(uuid(5))
const answeredAt = DateTime.makeUnsafe('2027-01-04T23:30:00.000Z')
const occurredAt = DateTime.makeUnsafe('2027-01-05T09:00:00.000Z')

const activity: LearningActivity = {
  userId: UserId.make(uuid(6)),
  pathId,
  examSessionId: ExamSessionId.make(uuid(7)),
  occurredAt,
  answers: [],
  completedRounds: [],
  finishedExam: Option.none(),
  achievements: [],
}

const recipient = {
  userId: activity.userId,
  pathId,
  examSessionId: activity.examSessionId,
}

const awardOf = (answer: AnswerFact) =>
  XpAwardPolicy.answerAwards({ ...activity, answers: [answer] })[0]!

const written = (isCorrect: boolean, assistance: 'none' | 'note' | 'explanation', due: boolean) =>
  AnswerFact.Written({ questionId, isCorrect, assistance, isDueReview: due, answeredAt })

describe('XpAwardPolicy', () => {
  it.each([
    [true, 'none', false, 3],
    [true, 'note', false, 2],
    [true, 'explanation', false, 1],
    [false, 'none', false, 1],
    [true, 'none', true, 4],
    [false, 'explanation', true, 2],
  ] as const)(
    'a written answer, correct %s with %s assistance and due review %s, earns %i',
    (isCorrect, assistance, due, amount) => {
      expect(awardOf(written(isCorrect, assistance, due)).amount).toBe(amount)
    },
  )

  it('keys every answer so that it earns as often as it may', () => {
    expect(
      [
        written(true, 'none', false),
        AnswerFact.OralSelfAssessment({ questionId: oralQuestionId, answeredAt }),
        AnswerFact.QuizCheck({
          quizId,
          position: OralQuizCheckPosition.make(2),
          isCorrect: true,
          answeredAt,
        }),
        AnswerFact.QuizCheck({
          quizId,
          position: OralQuizCheckPosition.make(3),
          isCorrect: false,
          answeredAt,
        }),
        AnswerFact.ExamAnswer({ questionId, isCorrect: true, answeredAt }),
        AnswerFact.ExamAnswer({ questionId, isCorrect: false, answeredAt }),
      ]
        .map(awardOf)
        .map(({ reason, amount, awardKey }) => [reason, amount, awardKey]),
    ).toEqual([
      ['written_answer', 3, `written:${questionId}:2027-01-05`],
      ['oral_self_assessment', 2, `oral:${oralQuestionId}:2027-01-05`],
      ['quiz_check', 2, `quiz:${quizId}:2`],
      ['quiz_check', 1, `quiz:${quizId}:3`],
      ['exam_answer', 2, `written:${questionId}:2027-01-05`],
      ['exam_answer', 1, `written:${questionId}:2027-01-05`],
    ])
    expect(awardOf(written(true, 'none', false))).toMatchObject({
      ...recipient,
      awardedAt: answeredAt,
    })
  })

  const Instant = Schema.Int.check(
    Schema.isBetween({
      minimum: DateTime.toEpochMillis(answeredAt),
      maximum: DateTime.toEpochMillis(answeredAt) + 1000 * 60 * 60 * 20,
    }),
  )

  it.prop(
    'shares one award key between study and exam answers of a question on one study day',
    [Instant, Instant],
    ([first, second]) => {
      const at = (millis: number) => DateTime.makeUnsafe(millis)

      expect(
        awardOf(AnswerFact.ExamAnswer({ questionId, isCorrect: true, answeredAt: at(first) }))
          .awardKey,
      ).toBe(
        awardOf(
          AnswerFact.Written({
            questionId,
            isCorrect: false,
            assistance: 'none',
            isDueReview: false,
            answeredAt: at(second),
          }),
        ).awardKey,
      )
    },
  )

  it.each([
    [false, 10],
    [true, 20],
  ])('finishing an exam, passed: %s, earns %i once per attempt', (passed, amount) => {
    expect(XpAwardPolicy.finishedExamAward(activity, { attemptId, passed })).toEqual({
      ...recipient,
      reason: 'exam_finished',
      amount,
      awardKey: `exam-finished:${attemptId}`,
      awardedAt: occurredAt,
    })
    expect(XpAwardPolicy.finishedExamDailyLimit).toBe(3)
  })

  it('pays a thousand for a round of a part, once', () => {
    expect(
      XpAwardPolicy.completedRoundAward(activity, {
        part: 'oral',
        round: LearningRoundNumber.make(2),
      }),
    ).toEqual({
      ...recipient,
      reason: 'round_completed',
      amount: 1000,
      awardKey: `round:${pathId}:oral:2`,
      awardedAt: occurredAt,
    })
  })

  it('pays a badge its own XP, once per account', () => {
    expect(XpAwardPolicy.badgeAward(activity, 'streak_7')).toEqual({
      ...recipient,
      reason: 'badge',
      badgeCode: 'streak_7',
      amount: badgeRewards.streak_7,
      awardKey: 'badge:streak_7',
      awardedAt: occurredAt,
    })
  })
})
