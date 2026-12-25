import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  favoritesStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { Option } from 'effect'

import type { ReviewScope } from './SessionNextStep.js'
import * as SessionSettingsPolicy from './SessionSettingsPolicy.js'
import type { StudySession } from './StudySession.js'

export const suggestedReview = (
  session: Pick<StudySession, 'kind' | 'categoryId'>,
  due: {
    readonly scope: QuestionCount
    readonly path: QuestionCount
  },
): Option.Option<ReviewScope> => {
  if (session.kind === reviewStudySession) {
    if (due.scope > 0) {
      return Option.some({ categoryId: session.categoryId })
    }

    return Option.isSome(session.categoryId) && due.path > 0
      ? Option.some({ categoryId: Option.none() })
      : Option.none()
  }

  if (session.kind === favoritesStudySession) {
    return Option.none()
  }

  return due.path >= SessionSettingsPolicy.defaultReviewQuestionCount
    ? Option.some({ categoryId: Option.none() })
    : Option.none()
}
