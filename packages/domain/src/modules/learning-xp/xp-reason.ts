import { Schema } from 'effect'

export const writtenAnswerXpReason = 'written_answer'
export const oralSelfAssessmentXpReason = 'oral_self_assessment'
export const quizCheckXpReason = 'quiz_check'
export const examAnswerXpReason = 'exam_answer'
export const finishedExamXpReason = 'exam_finished'
export const completedRoundXpReason = 'round_completed'
export const badgeXpReason = 'badge'

export const xpReasonValues = [
  writtenAnswerXpReason,
  oralSelfAssessmentXpReason,
  quizCheckXpReason,
  examAnswerXpReason,
  finishedExamXpReason,
  completedRoundXpReason,
  badgeXpReason,
] as const

export const XpReason = Schema.Literals(xpReasonValues)

export type XpReason = typeof XpReason.Type

export const XpAwardCount = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('XpAwardCount'),
)

export type XpAwardCount = typeof XpAwardCount.Type
