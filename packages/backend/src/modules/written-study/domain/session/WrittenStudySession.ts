import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  SessionQuestionPosition,
  StudySessionId,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Schema } from 'effect'

export const SubmittedAnswer = Schema.Struct({
  answerId: QuestionAnswerId,
  isCorrect: Schema.Boolean,
  isAssisted: Schema.Boolean,
})

export type SubmittedAnswer = typeof SubmittedAnswer.Type

export const SheetQuestion = Schema.Struct({
  position: SessionQuestionPosition,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  isWithdrawn: Schema.Boolean,
  explanationOpenedAt: Schema.Option(DateTimeUtc),
  noteOpenedAt: Schema.Option(DateTimeUtc),
  hasNote: Schema.Boolean,
  answer: Schema.Option(SubmittedAnswer),
  options: Schema.Array(Schema.Struct({ id: QuestionAnswerId, isCorrect: Schema.Boolean })),
})

export type SheetQuestion = typeof SheetQuestion.Type

export const WrittenStudySession = Schema.Struct({
  id: StudySessionId,
  kind: StudySessionKind,
  documentId: Schema.Option(ReferenceDocumentId),
  goalVersion: UserExamGoalVersion,
  currentPosition: SessionQuestionPosition,
  endedAt: Schema.Option(DateTimeUtc),
  questions: Schema.Array(SheetQuestion),
})

export type WrittenStudySession = typeof WrittenStudySession.Type
