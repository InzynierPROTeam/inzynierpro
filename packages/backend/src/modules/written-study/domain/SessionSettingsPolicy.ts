import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  coveredQuestions,
  type SessionQuestionSelection,
  uncoveredQuestions,
} from '@inzpro/domain/modules/learning/study-session'
import { Option } from 'effect'
import type { SessionCountSettings } from '~backend/modules/learning/public.js'

import type { DocumentQuestionPool } from './StudyMaterial.js'

const fixedQuestionCountLimit = 25

export const defaultReviewQuestionCount = 25

export const writtenStudySettings = (availableCount: QuestionCount): SessionCountSettings => ({
  defaultQuestionCount: availableCount,
  canChangeQuestionCount: availableCount > fixedQuestionCountLimit,
  minimumQuestionCount:
    availableCount > fixedQuestionCountLimit ? QuestionCount.make(1) : availableCount,
  maximumQuestionCount: availableCount,
})

export const favoritesSessionSettings = (
  favoriteQuestionCount: QuestionCount,
): Option.Option<SessionCountSettings> =>
  favoriteQuestionCount === 0
    ? Option.none()
    : Option.some(writtenStudySettings(favoriteQuestionCount))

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

export const sessionQuestionPool = (
  document: Pick<DocumentQuestionPool, 'availableQuestionCount' | 'completedQuestionCount'>,
): { selection: SessionQuestionSelection; questionCount: QuestionCount } =>
  document.availableQuestionCount > 0 &&
  document.completedQuestionCount >= document.availableQuestionCount
    ? { selection: coveredQuestions, questionCount: document.availableQuestionCount }
    : {
        selection: uncoveredQuestions,
        questionCount: QuestionCount.make(
          document.availableQuestionCount - document.completedQuestionCount,
        ),
      }
