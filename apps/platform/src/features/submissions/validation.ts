import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  AppReportCategory,
  appReportTextMaxLength,
} from '@inzpro/domain/modules/submissions/app-report'
import {
  DeclaredExamResult,
  examFeedbackStepValues,
  examFeedbackTextMaxLength,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import {
  questionReportCommentMaxLength,
  QuestionReportKind,
  requiresQuestionReportComment,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  maxRecalledQuestionsPerSet,
  minRecalledQuestionsPerSet,
  recalledQuestionNoteMaxLength,
  recalledQuestionTextMaxLength,
  WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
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

export const RecalledQuestionFormValues = Schema.Struct({
  text: Schema.String.check(
    Schema.isPattern(/\S/, { message: 'Wpisz treść zapamiętanego pytania.' }),
    Schema.isMaxLength(recalledQuestionTextMaxLength, {
      message: `Treść pytania może mieć maksymalnie ${recalledQuestionTextMaxLength} znaków.`,
    }),
  ),
  wordingCertainty: Schema.String.check(
    Schema.makeFilter(Schema.is(WordingCertainty), {
      message: 'Zaznacz, jak dobrze pamiętasz to pytanie.',
    }),
  ).pipe(Schema.decodeTo(WordingCertainty)),
  note: Schema.String.check(
    Schema.isMaxLength(recalledQuestionNoteMaxLength, {
      message: `Uwaga może mieć maksymalnie ${recalledQuestionNoteMaxLength} znaków.`,
    }),
  ),
})

export type RecalledQuestionFormValues = typeof RecalledQuestionFormValues.Type

export const emptyRecalledQuestion: typeof RecalledQuestionFormValues.Encoded = {
  text: '',
  wordingCertainty: '',
  note: '',
}

export const RecalledQuestionSetFormValues = Schema.Struct({
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  examPart: ExamPart,
  examDate: Schema.NullOr(UtcIsoDateTime),
  items: Schema.mutable(Schema.Array(RecalledQuestionFormValues)).check(
    Schema.isMinLength(minRecalledQuestionsPerSet, { message: 'Dodaj co najmniej jedno pytanie.' }),
    Schema.isMaxLength(maxRecalledQuestionsPerSet, {
      message: `Zestaw może mieć maksymalnie ${maxRecalledQuestionsPerSet} pytań.`,
    }),
  ),
})

export type RecalledQuestionSetFormValues = typeof RecalledQuestionSetFormValues.Type

export const AppReportFormValues = Schema.Struct({
  category: Schema.String.check(
    Schema.makeFilter(Schema.is(AppReportCategory), { message: 'Wybierz rodzaj zgłoszenia.' }),
  ).pipe(Schema.decodeTo(AppReportCategory)),
  text: Schema.String.check(
    Schema.isPattern(/\S/, { message: 'Opisz problem lub pomysł.' }),
    Schema.isMaxLength(appReportTextMaxLength, {
      message: `Opis może mieć maksymalnie ${appReportTextMaxLength} znaków.`,
    }),
  ),
})

export type AppReportFormValues = typeof AppReportFormValues.Type

const examFeedbackText = Schema.String.check(
  Schema.isMaxLength(examFeedbackTextMaxLength, {
    message: `Odpowiedź może mieć maksymalnie ${examFeedbackTextMaxLength} znaków.`,
  }),
)

export const ExamFeedbackPartFormValues = Schema.Struct({
  examPart: Schema.String.check(
    Schema.makeFilter(Schema.is(ExamPart), { message: 'Wybierz egzamin.' }),
  ).pipe(Schema.decodeTo(ExamPart)),
})

export const ExamFeedbackResultFormValues = Schema.Struct({
  declaredResult: Schema.NullOr(DeclaredExamResult),
})

export const ExamFeedbackScaleFormValues = Schema.Struct({ score: Schema.NullOr(Schema.Int) })

export const ExamFeedbackOpinionFormValues = Schema.Struct({
  opinion: examFeedbackText,
  opinionQuoteConsent: Schema.Boolean,
  suggestions: examFeedbackText,
})

export const examFeedbackSummaryStep = examFeedbackStepValues.length + 1

export const ExamFeedbackSearch = Schema.Struct({
  egzamin: Schema.optional(ExamPart),
  krok: Schema.optional(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: examFeedbackSummaryStep })),
  ),
})

export type ExamFeedbackSearch = typeof ExamFeedbackSearch.Type

export const RecalledQuestionSetSearch = Schema.Struct({ egzamin: Schema.optional(ExamPart) })
