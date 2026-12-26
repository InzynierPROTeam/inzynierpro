import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { SessionQuestionSelection } from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  LearningRoundNumber,
  LearningRoundProgress,
} from '~backend/modules/learning/public.js'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  DocumentQuestion,
  DocumentQuestionPool,
  SessionCandidate,
  SessionDocument,
} from '../../domain/StudyMaterial.js'

export class StudyMaterialReader extends Context.Service<
  StudyMaterialReader,
  {
    readonly learningRound: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<LearningRoundProgress, InfrastructureError>
    readonly documents: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DocumentQuestionPool>, InfrastructureError | InvalidCursor>
    readonly documentQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DocumentQuestion>, InfrastructureError | InvalidCursor>
    readonly document: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<DocumentQuestionPool>, InfrastructureError>
    readonly nextDocument: (
      userId: UserId,
      pathId: QualificationPathId,
      continuation: {
        readonly round: LearningRoundNumber
        readonly fromDocumentId: Option.Option<ReferenceDocumentId>
        readonly skipsStartDocument: boolean
      },
    ) => Effect.Effect<Option.Option<DocumentQuestionPool>, InfrastructureError>
    readonly pathDocument: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SessionDocument>, InfrastructureError>
    readonly isPathQuestion: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly sessionCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      documentId: ReferenceDocumentId,
      selection: SessionQuestionSelection,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
  }
>()('backend/written-study/StudyMaterialReader') {}
