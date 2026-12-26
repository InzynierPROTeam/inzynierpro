import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { FavoriteQuestionItem, QuestionNoteItem } from '../../domain/PersonalQuestion.js'
import type { SessionCandidate } from '../../domain/StudyMaterial.js'

export class PersonalQuestionReader extends Context.Service<
  PersonalQuestionReader,
  {
    readonly favoriteCount: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
    ) => Effect.Effect<QuestionCount, InfrastructureError>
    readonly favoriteCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      limit: QuestionCount,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
    readonly favorites: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<FavoriteQuestionItem>, InfrastructureError | InvalidCursor>
    readonly notes: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: Option.Option<OralQuestionCategoryId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QuestionNoteItem>, InfrastructureError | InvalidCursor>
  }
>()('backend/oral-study/PersonalQuestionReader') {}
