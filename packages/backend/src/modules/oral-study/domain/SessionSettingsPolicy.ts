import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'
import type { SessionCountSettings } from '~backend/modules/learning/public.js'

export const defaultStudyQuestionCount = QuestionCount.make(10)

export const defaultReviewQuestionCount = QuestionCount.make(10)

export const oralStudySettings = (availableCount: QuestionCount): SessionCountSettings => {
  const canChangeQuestionCount = availableCount > defaultStudyQuestionCount

  return {
    defaultQuestionCount: canChangeQuestionCount ? defaultStudyQuestionCount : availableCount,
    canChangeQuestionCount,
    minimumQuestionCount: canChangeQuestionCount ? QuestionCount.make(1) : availableCount,
    maximumQuestionCount: availableCount,
  }
}

export const reviewSessionSettings = (
  dueCount: QuestionCount,
): Option.Option<SessionCountSettings> =>
  dueCount === 0
    ? Option.none()
    : Option.some({
        defaultQuestionCount: QuestionCount.make(Math.min(defaultReviewQuestionCount, dueCount)),
        canChangeQuestionCount: dueCount > 1,
        minimumQuestionCount: QuestionCount.make(1),
        maximumQuestionCount: dueCount,
      })

export const favoritesSessionSettings = reviewSessionSettings
