import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { LearningRoundNumber } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StudyProgressRepository extends Context.Service<
  StudyProgressRepository,
  {
    readonly cover: (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: OralQuestionId,
      oralRevisionId: OralRevisionId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, InfrastructureError>
    readonly storeRound: (
      userId: UserId,
      pathId: QualificationPathId,
      round: LearningRoundNumber,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deletePath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/StudyProgressRepository') {}
