import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { Option } from 'effect'
import type { ReviewQueue } from '~backend/modules/learning/domain/ReviewQueueModel.js'
import type { SessionCountSettings } from '~backend/modules/learning/domain/SessionCountRules.js'
import type { OralCategoryQuestionPool } from '~backend/modules/oral-study/domain/OralCategoryModel.js'

export type OralReviewPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly questionScope: OralQuestionScope
  readonly category: Option.Option<OralCategoryQuestionPool>
  readonly queue: ReviewQueue
  readonly settings: Option.Option<SessionCountSettings>
  readonly reportedInMyChamberQuestionCount: Option.Option<QuestionCount>
}
