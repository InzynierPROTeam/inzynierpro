import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  type BadgeCode,
  perfectWrittenSessionBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { type DateTime, Option } from 'effect'
import { LearningAchievement, xpStudyDate } from '~backend/modules/learning-xp/public.js'

import type { AssistanceLevel } from './WrittenReviewPolicy.js'
import type { WrittenStudySession } from './WrittenStudySession.js'

const writtenAwards = {
  base: 1,
  independentCorrect: 2,
  noteCorrect: 1,
  explanationCorrect: 0,
  dueReview: 1,
} as const

const perfectSessionMinimumQuestions = 10

export const writtenAnswerXp = (answer: {
  readonly isCorrect: boolean
  readonly assistance: AssistanceLevel
  readonly isDueReview: boolean
}) =>
  LearningXp.make(
    writtenAwards.base +
      (answer.isCorrect
        ? {
            none: writtenAwards.independentCorrect,
            note: writtenAwards.noteCorrect,
            explanation: writtenAwards.explanationCorrect,
          }[answer.assistance]
        : 0) +
      (answer.isDueReview ? writtenAwards.dueReview : 0),
  )

export const writtenAnswerXpKey = (questionId: WrittenQuestionId, answeredAt: DateTime.Utc) =>
  `written:${questionId}:${xpStudyDate(answeredAt)}`

const isPerfectSession = ({ kind, questions }: WrittenStudySession) =>
  kind === regularStudySession &&
  questions.length >= perfectSessionMinimumQuestions &&
  questions.every(({ answer }) =>
    Option.exists(answer, ({ isCorrect, isAssisted }) => isCorrect && !isAssisted),
  )

export type EndedSessionRewards = {
  readonly achievements: ReadonlyArray<LearningAchievement>
  readonly badges: ReadonlyArray<BadgeCode>
}

export const endedSessionRewards = (session: WrittenStudySession): EndedSessionRewards => ({
  achievements: session.questions.some(({ answer }) => Option.isSome(answer))
    ? [LearningAchievement.FinishedSession({ part: writtenExamAccess, kind: session.kind })]
    : [],
  badges: isPerfectSession(session) ? [perfectWrittenSessionBadge] : [],
})
