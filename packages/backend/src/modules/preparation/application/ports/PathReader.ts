import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  PathLearner,
  SessionLearner,
  UserExamGoal,
  UserQualificationPath,
} from '../../domain/LearnerPath.js'

export class PathReader extends Context.Service<
  PathReader,
  {
    readonly find: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<UserQualificationPath>, InfrastructureError>
    readonly page: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<UserQualificationPath>, InfrastructureError | InvalidCursor>
    readonly active: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<UserQualificationPath>, InfrastructureError>
    readonly count: (userId: UserId) => Effect.Effect<number, InfrastructureError>
    readonly sessionLearners: (
      sessionId: ExamSessionId,
      after: Option.Option<UserId>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<SessionLearner>, InfrastructureError>
    readonly activeLearners: (
      pathId: QualificationPathId,
      after: Option.Option<UserId>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<PathLearner>, InfrastructureError>
    readonly findGoal: (
      userId: UserId,
      pathId: QualificationPathId,
      version: UserExamGoalVersion,
    ) => Effect.Effect<Option.Option<UserExamGoal>, InfrastructureError>
    readonly goalHistory: (
      userId: UserId,
      pathId: QualificationPathId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<UserExamGoal>, InfrastructureError | InvalidCursor>
  }
>()('backend/preparation/PathReader') {}
