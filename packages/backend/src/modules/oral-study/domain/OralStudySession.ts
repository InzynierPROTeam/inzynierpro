import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  SessionQuestionPosition,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Schema } from 'effect'

export const SheetQuestion = Schema.Struct({
  position: SessionQuestionPosition,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  isWithdrawn: Schema.Boolean,
  selfAssessment: Schema.Option(OralSelfAssessment),
})

export type SheetQuestion = typeof SheetQuestion.Type

export const OralStudySession = Schema.Struct({
  id: OralStudySessionId,
  kind: StudySessionKind,
  categoryId: Schema.Option(OralQuestionCategoryId),
  goalVersion: UserExamGoalVersion,
  currentPosition: SessionQuestionPosition,
  endedAt: Schema.Option(DateTimeUtc),
  questions: Schema.Array(SheetQuestion),
})

export type OralStudySession = typeof OralStudySession.Type
