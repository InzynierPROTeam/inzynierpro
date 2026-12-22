import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Option } from 'effect'
import type { ReviewQueue } from '~backend/modules/learning/domain/ReviewQueueModel.js'
import type { SessionCountSettings } from '~backend/modules/learning/domain/SessionCountRules.js'
import type { SessionDocument } from '~backend/modules/written-study/domain/StudyDocumentModel.js'

export type ReviewPreview = {
  readonly qualificationPathId: QualificationPathId
  readonly document: Option.Option<SessionDocument>
  readonly queue: ReviewQueue
  readonly settings: Option.Option<SessionCountSettings>
}
