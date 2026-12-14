import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { examFeedbackStepValues } from '@inzpro/domain/modules/submissions/exam-feedback'
import { Schema } from 'effect'

export const examFeedbackSummaryStep = examFeedbackStepValues.length + 1

export const ExamFeedbackSearch = Schema.Struct({
  egzamin: Schema.optional(ExamPart),
  krok: Schema.optional(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: examFeedbackSummaryStep })),
  ),
})

export type ExamFeedbackSearch = typeof ExamFeedbackSearch.Type

export const RecalledQuestionSetSearch = Schema.Struct({ egzamin: Schema.optional(ExamPart) })
