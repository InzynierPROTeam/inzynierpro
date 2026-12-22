import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionNote } from '~api/modules/learning/domain/question-note.model.js'
import type { SessionDocument } from '~api/modules/written-study/domain/study-document.model.js'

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
