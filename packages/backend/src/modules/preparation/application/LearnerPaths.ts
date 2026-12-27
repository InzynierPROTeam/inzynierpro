import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { PathLearner, SessionLearner, UserQualificationPath } from '../domain/LearnerPath.js'
import { PathReader } from './ports/PathReader.js'

export class LearnerPaths extends Context.Service<
  LearnerPaths,
  {
    readonly active: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<UserQualificationPath>, InfrastructureError>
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
  }
>()('backend/preparation/LearnerPaths') {
  static readonly layer = Layer.effect(
    LearnerPaths,
    Effect.gen(function* () {
      const pathReader = yield* PathReader

      return LearnerPaths.of({
        active: Effect.fn('Preparation.LearnerPaths.active')(userId => pathReader.active(userId)),
        sessionLearners: Effect.fn('Preparation.LearnerPaths.sessionLearners')(
          (sessionId, after, limit) => pathReader.sessionLearners(sessionId, after, limit),
        ),
        activeLearners: Effect.fn('Preparation.LearnerPaths.activeLearners')(
          (pathId, after, limit) => pathReader.activeLearners(pathId, after, limit),
        ),
      })
    }),
  )
}
