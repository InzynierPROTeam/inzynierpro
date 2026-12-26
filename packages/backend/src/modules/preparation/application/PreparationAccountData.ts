import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'

export class PreparationAccountData extends Context.Service<
  PreparationAccountData,
  {
    readonly lockAssignedPaths: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/preparation/PreparationAccountData') {
  static readonly layer = Layer.effect(
    PreparationAccountData,
    Effect.gen(function* () {
      const assignmentRepository = yield* AssignmentRepository
      const checklistRepository = yield* ChecklistRepository

      return PreparationAccountData.of({
        lockAssignedPaths: Effect.fn('Preparation.PreparationAccountData.lockAssignedPaths')(
          userId => assignmentRepository.lockAll(userId),
        ),
        forgetAccount: Effect.fn('Preparation.PreparationAccountData.forgetAccount')(userId =>
          assignmentRepository.deleteAccount(userId),
        ),
        resetPath: Effect.fn('Preparation.PreparationAccountData.resetPath')((userId, pathId) =>
          checklistRepository.resetPath(userId, pathId),
        ),
      })
    }),
  )
}
