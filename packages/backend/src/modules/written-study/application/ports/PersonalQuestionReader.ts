import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  FavoriteQuestionItem,
  QuestionAnnotation,
  QuestionNoteItem,
} from '../../domain/PersonalQuestion.js'
import type { SessionCandidate } from '../../domain/StudyMaterial.js'

export class PersonalQuestionReader extends Context.Service<
  PersonalQuestionReader,
  {
    readonly favoriteCount: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
    ) => Effect.Effect<QuestionCount, InfrastructureError>
    readonly favoriteCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
    readonly favorites: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<FavoriteQuestionItem>, InfrastructureError | InvalidCursor>
    readonly notes: (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QuestionNoteItem>, InfrastructureError | InvalidCursor>
    readonly annotations: (
      userId: UserId,
      questionIds: Arr.NonEmptyReadonlyArray<WrittenQuestionId>,
    ) => Effect.Effect<ReadonlyMap<WrittenQuestionId, QuestionAnnotation>, InfrastructureError>
  }
>()('backend/written-study/PersonalQuestionReader') {}
