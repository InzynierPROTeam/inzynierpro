import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { QuestionNote } from '~backend/modules/learning/domain/QuestionNoteModel.js'

type ListedOralQuestion = {
  readonly questionId: OralQuestionId
  readonly body: RichContent
  readonly category: { readonly id: OralQuestionCategoryId; readonly name: string }
}

export type OralFavoriteQuestionItem = ListedOralQuestion & { readonly hasNote: boolean }

export type OralQuestionNoteItem = ListedOralQuestion & {
  readonly isWithdrawn: boolean
  readonly isFavorite: boolean
  readonly note: QuestionNote
}
