import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionChange } from '@inzpro/domain/modules/material-updates/material-update'
import { Schema } from 'effect'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const ChangedWrittenQuestion = Schema.Struct({
  questionId: WrittenQuestionId,
  change: QuestionChange,
  changedAt: UtcIsoDateTime,
  isWithdrawn: Schema.Boolean,
  body: Schema.NonEmptyString,
  document: Schema.Struct({ code: ReferenceDocumentCode, title: Schema.String }),
})

export type ChangedWrittenQuestion = typeof ChangedWrittenQuestion.Type

export const ChangedWrittenQuestionsResponse = CursorPaginatedResponse(ChangedWrittenQuestion)

export type ChangedWrittenQuestionsResponse = typeof ChangedWrittenQuestionsResponse.Type

export const ChangedOralQuestion = Schema.Struct({
  questionId: OralQuestionId,
  change: QuestionChange,
  changedAt: UtcIsoDateTime,
  isWithdrawn: Schema.Boolean,
  body: ResolvedRichContent,
  category: Schema.Struct({ id: OralQuestionCategoryId, name: Schema.String }),
})

export type ChangedOralQuestion = typeof ChangedOralQuestion.Type

export const ChangedOralQuestionsResponse = CursorPaginatedResponse(ChangedOralQuestion)

export type ChangedOralQuestionsResponse = typeof ChangedOralQuestionsResponse.Type
