import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import type { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Data, type DateTime } from 'effect'

export type SessionEvent = Data.TaggedEnum<{
  QuestionAssessed: {
    readonly position: SessionQuestionPosition
    readonly questionId: OralQuestionId
    readonly oralRevisionId: OralRevisionId
    readonly selfAssessment: OralSelfAssessment
    readonly continueAt: SessionQuestionPosition
    readonly assessedAt: DateTime.Utc
  }
  SessionEnded: { readonly at: DateTime.Utc }
}>

export const SessionEvent = Data.taggedEnum<SessionEvent>()
