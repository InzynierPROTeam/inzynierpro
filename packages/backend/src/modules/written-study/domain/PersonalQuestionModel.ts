import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionNote } from '~backend/modules/learning/domain/QuestionNoteModel.js'
import type { SessionDocument } from '~backend/modules/written-study/domain/StudyDocumentModel.js'

type ListedQuestion = {
  readonly questionId: WrittenQuestionId
  readonly body: string
  readonly document: SessionDocument
}

export type FavoriteQuestionItem = ListedQuestion & { readonly hasNote: boolean }

export type QuestionNoteItem = ListedQuestion & {
  readonly isWithdrawn: boolean
  readonly isFavorite: boolean
  readonly note: QuestionNote
}
