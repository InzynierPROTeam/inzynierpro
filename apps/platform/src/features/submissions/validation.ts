import {
  questionReportCommentMaxLength,
  QuestionReportKind,
  requiresQuestionReportComment,
} from '@inzpro/domain/modules/submissions/question-report'
import { Schema } from 'effect'

export const QuestionReportFormValues = Schema.Struct({
  kind: Schema.String.check(
    Schema.makeFilter(Schema.is(QuestionReportKind), { message: 'Wybierz rodzaj problemu.' }),
  ).pipe(Schema.decodeTo(QuestionReportKind)),
  comment: Schema.String.check(
    Schema.isMaxLength(questionReportCommentMaxLength, {
      message: `Komentarz może mieć maksymalnie ${questionReportCommentMaxLength} znaków.`,
    }),
  ),
}).check(
  Schema.makeFilter(values =>
    Schema.is(QuestionReportKind)(values.kind) &&
    requiresQuestionReportComment(values.kind) &&
    values.comment.trim().length === 0
      ? { path: ['comment'], issue: 'Opisz krótko, na czym polega problem.' }
      : undefined,
  ),
)

export type QuestionReportFormValues = typeof QuestionReportFormValues.Type
