import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { LearningMode } from '@inzpro/domain/modules/learning/review'

import type { AssistanceLevel } from './WrittenReviewPolicy.js'

export type AnsweredStatistic = {
  readonly questionRevisionId: QuestionRevisionId
  readonly answerId: QuestionAnswerId
  readonly isCorrect: boolean
  readonly mode: LearningMode
  readonly assistance: AssistanceLevel
  readonly studyDay: DateTimeUtc
}
