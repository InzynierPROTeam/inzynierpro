import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { Option } from 'effect'
import type { SessionCountSettings } from '~api/modules/learning/domain/session-count.rules.js'
import type { OralCategoryQuestionPool } from '~api/modules/oral-study/domain/oral-category.model.js'

export type OralFavoritesPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly category: Option.Option<OralCategoryQuestionPool>
  readonly favoriteQuestionCount: QuestionCount
  readonly settings: Option.Option<SessionCountSettings>
}
