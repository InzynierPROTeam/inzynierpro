import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionChange } from '@inzpro/domain/modules/material-updates/material-update'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { DateTime } from 'effect'

export type ChangedWrittenQuestion = {
  readonly questionId: WrittenQuestionId
  readonly change: QuestionChange
  readonly changedAt: DateTime.Utc
  readonly isWithdrawn: boolean
  readonly body: string
  readonly document: { readonly code: ReferenceDocumentCode; readonly title: string }
}

export type ChangedOralQuestion = {
  readonly questionId: OralQuestionId
  readonly change: QuestionChange
  readonly changedAt: DateTime.Utc
  readonly isWithdrawn: boolean
  readonly body: RichContent
  readonly category: { readonly id: OralQuestionCategoryId; readonly name: string }
}
