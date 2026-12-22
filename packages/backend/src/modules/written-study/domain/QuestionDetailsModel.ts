import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/domain/QuestionNoteModel.js'

export type QuestionDetails = {
  readonly questionId: WrittenQuestionId
  readonly questionRevisionId: QuestionRevisionId
  readonly body: string
  readonly answers: ReadonlyArray<{
    readonly id: QuestionAnswerId
    readonly text: string
    readonly isCorrect: boolean
  }>
  readonly explanation: RichContent
  readonly learning: {
    readonly answerCount: QuestionCount
    readonly correctCount: QuestionCount
    readonly hasEarlierAttempts: boolean
    readonly lastAnswer: Option.Option<{
      readonly answeredAt: DateTimeUtc
      readonly isCorrect: boolean
      readonly isAssisted: boolean
    }>
    readonly reviewAvailableAt: Option.Option<DateTimeUtc>
  }
  readonly isFavorite: boolean
  readonly note: Option.Option<QuestionNote>
}
