import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  favoritesStudySession,
  reviewStudySession,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { Option } from 'effect'

export const suggestedReviewScope = <Scope>(
  session: { readonly kind: StudySessionKind; readonly scope: Option.Option<Scope> },
  due: {
    readonly scope: QuestionCount
    readonly path: QuestionCount
  },
  dueCountWorthSuggesting: number,
): Option.Option<Option.Option<Scope>> => {
  if (session.kind === reviewStudySession) {
    if (due.scope > 0) {
      return Option.some(session.scope)
    }

    return Option.isSome(session.scope) && due.path > 0 ? Option.some(Option.none()) : Option.none()
  }

  if (session.kind === favoritesStudySession) {
    return Option.none()
  }

  return due.path >= dueCountWorthSuggesting ? Option.some(Option.none()) : Option.none()
}
