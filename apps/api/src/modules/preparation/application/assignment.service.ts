import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'

import type { PreparationWriteError } from './errors.js'
import { PreparationRepository } from './preparation.repository.js'

export class AssignmentService extends Context.Service<
  AssignmentService,
  {
    readonly lockForShare: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, PreparationWriteError>
    readonly lockForUpdate: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, PreparationWriteError>
    readonly lockAssignedPaths: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, PreparationWriteError>
    readonly advanceVersion: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<UserQualificationPathVersion, PreparationWriteError>
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, PreparationWriteError>
  }
>()('api/modules/preparation/AssignmentService') {
  static readonly layer = Layer.effect(
    AssignmentService,
    Effect.gen(function* () {
      const preparationRepository = yield* PreparationRepository

      return AssignmentService.of({
        lockForShare: Effect.fn('AssignmentService.lockForShare')((userId, pathId) =>
          preparationRepository.lockAssignmentForShare(userId, pathId),
        ),
        lockForUpdate: Effect.fn('AssignmentService.lockForUpdate')((userId, pathId) =>
          preparationRepository.lockAssignmentForUpdate(userId, pathId),
        ),
        lockAssignedPaths: Effect.fn('AssignmentService.lockAssignedPaths')(userId =>
          preparationRepository.lockAssignedPaths(userId),
        ),
        advanceVersion: Effect.fn('AssignmentService.advanceVersion')((userId, pathId) =>
          preparationRepository.advanceVersion(userId, pathId),
        ),
        forgetAccount: Effect.fn('AssignmentService.forgetAccount')(userId =>
          preparationRepository.deleteAssignments(userId),
        ),
      })
    }),
  )
}
