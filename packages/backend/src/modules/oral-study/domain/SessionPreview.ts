import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { Option } from 'effect'
import type { ReviewQueue, SessionCountSettings } from '~backend/modules/learning/public.js'

import type { CategoryQuestionPool, StudyGroupPool } from './StudyMaterial.js'

export type SessionPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly questionScope: OralQuestionScope
  readonly category: CategoryQuestionPool
  readonly groups: ReadonlyArray<StudyGroupPool & { readonly settings: SessionCountSettings }>
  readonly settings: SessionCountSettings
  readonly reportedInMyChamberQuestionCount: Option.Option<QuestionCount>
}

export type ReviewPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly questionScope: OralQuestionScope
  readonly category: Option.Option<CategoryQuestionPool>
  readonly queue: ReviewQueue
  readonly settings: Option.Option<SessionCountSettings>
  readonly reportedInMyChamberQuestionCount: Option.Option<QuestionCount>
}

export type FavoritesPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly category: Option.Option<CategoryQuestionPool>
  readonly favoriteQuestionCount: QuestionCount
  readonly settings: Option.Option<SessionCountSettings>
}
