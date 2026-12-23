import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import type { Option } from 'effect'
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

export type QuestionAnnotation = {
  readonly isFavorite: boolean
  readonly note: Option.Option<{
    readonly text: QuestionNoteText
    readonly updatedAt: DateTimeUtc
    readonly questionRevisionId: QuestionRevisionId
  }>
}
