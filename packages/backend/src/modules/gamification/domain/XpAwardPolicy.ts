import { type BadgeCode, badgeRewards } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  badgeXpReason,
  completedRoundXpReason,
  examAnswerXpReason,
  finishedExamXpReason,
  oralSelfAssessmentXpReason,
  quizCheckXpReason,
  writtenAnswerXpReason,
  type XpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'

import {
  AnswerFact,
  type CompletedRound,
  type FinishedFullExam,
  type LearningActivity,
} from './LearningActivity.js'
import { type BadgeXpAward, DailyXpAwardLimit, type XpAward } from './XpAward.js'
import * as XpPeriodPolicy from './XpPeriodPolicy.js'

const written = {
  base: 1,
  correct: { none: 2, note: 1, explanation: 0 },
  dueReview: 1,
} as const

const oral = { selfAssessment: 2, quizBase: 1, quizCorrect: 1 } as const

const exam = { answer: 1, correctAnswer: 1, finished: 10, passed: 10 } as const

const completedRoundXp = LearningXp.make(1000)

export const finishedExamDailyLimit = DailyXpAwardLimit.make(3)

type Recipient = Pick<LearningActivity, 'userId' | 'pathId' | 'examSessionId'>

const recipientOf = ({ userId, pathId, examSessionId }: Recipient) => ({
  userId,
  pathId,
  examSessionId,
})

const writtenQuestionKey = (
  answer: AnswerFact & { readonly _tag: 'Written' | 'ExamAnswer' },
): string => `written:${answer.questionId}:${XpPeriodPolicy.xpStudyDate(answer.answeredAt)}`

type AwardTerms = { readonly reason: XpReason; readonly amount: number; readonly awardKey: string }

const termsOf = AnswerFact.$match({
  Written: (answer): AwardTerms => ({
    reason: writtenAnswerXpReason,
    amount:
      written.base +
      (answer.isCorrect ? written.correct[answer.assistance] : 0) +
      (answer.isDueReview ? written.dueReview : 0),
    awardKey: writtenQuestionKey(answer),
  }),
  OralSelfAssessment: (answer): AwardTerms => ({
    reason: oralSelfAssessmentXpReason,
    amount: oral.selfAssessment,
    awardKey: `oral:${answer.questionId}:${XpPeriodPolicy.xpStudyDate(answer.answeredAt)}`,
  }),
  QuizCheck: (answer): AwardTerms => ({
    reason: quizCheckXpReason,
    amount: oral.quizBase + (answer.isCorrect ? oral.quizCorrect : 0),
    awardKey: `quiz:${answer.quizId}:${answer.position}`,
  }),
  ExamAnswer: (answer): AwardTerms => ({
    reason: examAnswerXpReason,
    amount: exam.answer + (answer.isCorrect ? exam.correctAnswer : 0),
    awardKey: writtenQuestionKey(answer),
  }),
})

export const answerAwards = (activity: LearningActivity): ReadonlyArray<XpAward> =>
  activity.answers.map(answer => {
    const terms = termsOf(answer)

    return {
      ...recipientOf(activity),
      reason: terms.reason,
      amount: LearningXp.make(terms.amount),
      awardKey: terms.awardKey,
      awardedAt: answer.answeredAt,
    }
  })

export const finishedExamAward = (
  activity: LearningActivity,
  { attemptId, passed }: FinishedFullExam,
): XpAward => ({
  ...recipientOf(activity),
  reason: finishedExamXpReason,
  amount: LearningXp.make(exam.finished + (passed ? exam.passed : 0)),
  awardKey: `exam-finished:${attemptId}`,
  awardedAt: activity.occurredAt,
})

export const completedRoundAward = (
  activity: LearningActivity,
  { part, round }: CompletedRound,
): XpAward => ({
  ...recipientOf(activity),
  reason: completedRoundXpReason,
  amount: completedRoundXp,
  awardKey: `round:${activity.pathId}:${part}:${round}`,
  awardedAt: activity.occurredAt,
})

export const badgeAward = (
  recipient: Recipient & Pick<LearningActivity, 'occurredAt'>,
  badgeCode: BadgeCode,
): BadgeXpAward => ({
  ...recipientOf(recipient),
  reason: badgeXpReason,
  badgeCode,
  amount: badgeRewards[badgeCode],
  awardKey: `badge:${badgeCode}`,
  awardedAt: recipient.occurredAt,
})
