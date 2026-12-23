import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { SessionQuestionSelection } from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { Option } from 'effect'
import type { ReviewQueue, SessionCountSettings } from '~backend/modules/learning/public.js'

import type { DocumentQuestionPool, SessionDocument } from './StudyMaterial.js'

export type SessionPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly document: DocumentQuestionPool
  readonly mode: 'written-study'
  readonly questionSelection: SessionQuestionSelection
  readonly availableQuestionCount: QuestionCount
  readonly settings: SessionCountSettings
}

export type ReviewPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly document: Option.Option<SessionDocument>
  readonly queue: ReviewQueue
  readonly settings: Option.Option<SessionCountSettings>
}

export type FavoritesPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly document: Option.Option<SessionDocument>
  readonly favoriteQuestionCount: QuestionCount
  readonly settings: Option.Option<SessionCountSettings>
}
