import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionNote } from '~api/modules/learning/domain/question-note.model.js'
import type { SessionDocument } from '~api/modules/written-study/domain/study-document.model.js'

export type FavoriteQuestionItem = {
  readonly questionId: WrittenQuestionId
  readonly body: string
  readonly document: SessionDocument
}

export type QuestionNoteItem = FavoriteQuestionItem & {
  readonly isWithdrawn: boolean
  readonly note: QuestionNote
}
