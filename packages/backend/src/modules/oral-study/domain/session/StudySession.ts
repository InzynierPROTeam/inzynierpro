import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import {
  StudySessionKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import {
  type OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import { type Option, Schema } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/public.js'

import type { SessionCandidate } from '../StudyMaterial.js'

export const StudySession = Schema.Struct({
  id: OralStudySessionId,
  kind: StudySessionKind,
  categoryId: Schema.OptionFromNullOr(OralQuestionCategoryId),
  categoryName: Schema.OptionFromNullOr(Schema.NonEmptyString),
  goalVersion: UserExamGoalVersion,
  questionCount: QuestionCount,
  currentPosition: SessionQuestionPosition,
  answeredCount: QuestionCount,
  skippedCount: QuestionCount,
  createdAt: DateTimeUtc,
  endedAt: Schema.OptionFromNullOr(DateTimeUtc),
})

export type StudySession = typeof StudySession.Type

export type StoredSelfAssessment = {
  readonly value: OralSelfAssessment
  readonly assessedAt: DateTimeUtc
}

export type SessionQuestion = {
  readonly sessionId: OralStudySessionId
  readonly position: SessionQuestionPosition
  readonly questionId: OralQuestionId
  readonly oralRevisionId: OralRevisionId
  readonly body: RichContent
  readonly answer: RichContent
  readonly expansion: Option.Option<RichContent>
  readonly note: Option.Option<QuestionNote>
  readonly isFavorite: boolean
  readonly isWithdrawn: boolean
  readonly selfAssessment: Option.Option<StoredSelfAssessment>
  readonly myChamberSourceKinds: ReadonlyArray<RegionalSourceKind>
}

export type NewStudySession = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
  readonly kind: StudySessionKind
  readonly goalVersion: UserExamGoalVersion
  readonly questions: ReadonlyArray<SessionCandidate>
}

export const StudySessionResultCounts = Schema.Struct({
  hard: QuestionCount,
  medium: QuestionCount,
  easy: QuestionCount,
})

export type StudySessionResultCounts = typeof StudySessionResultCounts.Type

export type SessionQuestionResult = {
  readonly position: SessionQuestionPosition
  readonly selfAssessment: Option.Option<OralSelfAssessment>
  readonly isWithdrawn: boolean
}
