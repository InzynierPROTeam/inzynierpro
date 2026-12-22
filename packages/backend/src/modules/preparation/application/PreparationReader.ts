import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type {
  PathLearner,
  UserExamGoal,
  UserQualificationPath,
} from '~backend/modules/preparation/domain/PreparationModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class PreparationReader extends Context.Service<
  PreparationReader,
  {
    readonly assignmentCount: (userId: UserId) => Effect.Effect<number, InfrastructureError>
    readonly paths: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<UserQualificationPath>, InfrastructureError | InvalidCursor>
    readonly activePaths: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<UserQualificationPath>, InfrastructureError>
    readonly path: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<UserQualificationPath>, InfrastructureError>
    readonly activeLearners: (
      pathId: QualificationPathId,
      after: Option.Option<UserId>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<PathLearner>, InfrastructureError>
    readonly goals: (
      userId: UserId,
      pathId: QualificationPathId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<UserExamGoal>, InfrastructureError | InvalidCursor>
  }
>()('api/modules/preparation/PreparationReader') {}
