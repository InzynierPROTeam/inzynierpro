import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type { ReviewQueue, StudyMoment } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { SessionCandidate } from '../../domain/StudyMaterial.js'

export class ReviewQueueReader extends Context.Service<
  ReviewQueueReader,
  {
    readonly queue: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      moment: StudyMoment,
    ) => Effect.Effect<ReviewQueue, InfrastructureError>
    readonly candidates: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      moment: StudyMoment,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
  }
>()('backend/written-study/ReviewQueueReader') {}
