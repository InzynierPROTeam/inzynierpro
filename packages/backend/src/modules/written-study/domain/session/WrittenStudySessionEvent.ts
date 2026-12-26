import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type {
  SessionAssistanceKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Data, type DateTime } from 'effect'

import type { AssistanceLevel } from '../WrittenReviewPolicy.js'
import type { SubmittedAnswer } from './WrittenStudySession.js'

export type SessionEvent = Data.TaggedEnum<{
  QuestionAnswered: {
    readonly position: SessionQuestionPosition
    readonly questionId: WrittenQuestionId
    readonly questionRevisionId: QuestionRevisionId
    readonly answer: SubmittedAnswer
    readonly assistance: AssistanceLevel
    readonly continueAt: SessionQuestionPosition
    readonly answeredAt: DateTime.Utc
  }
  AssistanceOpened: {
    readonly position: SessionQuestionPosition
    readonly kind: SessionAssistanceKind
    readonly at: DateTime.Utc
  }
  SessionEnded: { readonly at: DateTime.Utc }
}>

export const SessionEvent = Data.taggedEnum<SessionEvent>()
