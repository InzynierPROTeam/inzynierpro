import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { QuestionNote } from '~api/modules/learning/domain/question-note.model.js'

export type OralFavoriteQuestionItem = {
  readonly questionId: OralQuestionId
  readonly body: RichContent
  readonly category: { readonly id: OralQuestionCategoryId; readonly name: string }
}

export type OralQuestionNoteItem = OralFavoriteQuestionItem & {
  readonly isWithdrawn: boolean
  readonly note: QuestionNote
}
