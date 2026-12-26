import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  AttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Schema } from 'effect'

export const AttemptQuestion = Schema.Struct({
  position: AttemptQuestionPosition,
  section: ExamSectionPosition,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  body: Schema.NonEmptyString,
  answers: Schema.Array(Schema.Struct({ id: QuestionAnswerId, text: Schema.NonEmptyString })),
  isWithdrawn: Schema.Boolean,
  selectedAnswerId: Schema.Option(QuestionAnswerId),
  answeredAt: Schema.Option(DateTimeUtc),
  isFlagged: Schema.Boolean,
  version: AttemptQuestionVersion,
})

export type AttemptQuestion = typeof AttemptQuestion.Type
