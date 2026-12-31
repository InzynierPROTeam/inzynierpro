import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  OralStudyGroup,
  OralQuestionCategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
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
  SessionCandidate,
  StudyGroupPool,
  CategoryQuestionPool,
  CategoryQuestion,
} from '../../domain/StudyMaterial.js'

export class StudyMaterialReader extends Context.Service<
  StudyMaterialReader,
  {
    readonly learningRound: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<LearningRoundProgress, InfrastructureError>
    readonly categories: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<CategoryQuestionPool>, InfrastructureError | InvalidCursor>
    readonly categoryQuestions: (
      userId: UserId,
      pathId: QualificationPathId,
      categoryId: OralQuestionCategoryId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<CategoryQuestion>, InfrastructureError | InvalidCursor>
    readonly category: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      categoryId: OralQuestionCategoryId,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<Option.Option<CategoryQuestionPool>, InfrastructureError>
    readonly nextCategory: (
      userId: UserId,
      pathId: QualificationPathId,
      continuation: {
        readonly round: LearningRoundNumber
        readonly fromCategoryId: Option.Option<OralQuestionCategoryId>
        readonly skipsStartCategory: boolean
      },
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<Option.Option<CategoryQuestionPool>, InfrastructureError>
    readonly isPathQuestion: (
      pathId: QualificationPathId,
      questionId: OralQuestionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly groups: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      categoryId: OralQuestionCategoryId,
      reportedIn: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ReadonlyArray<StudyGroupPool>, InfrastructureError>
    readonly sessionCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
      categoryId: OralQuestionCategoryId,
      limit: QuestionCount,
      reportedIn: Option.Option<DistrictChamberId>,
      group: Option.Option<OralStudyGroup>,
    ) => Effect.Effect<ReadonlyArray<SessionCandidate>, InfrastructureError>
  }
>()('backend/oral-study/StudyMaterialReader') {}
