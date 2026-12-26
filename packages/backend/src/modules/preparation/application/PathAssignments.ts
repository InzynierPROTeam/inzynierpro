import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AssignmentRepository } from './ports/AssignmentRepository.js'

type OnAssignment<A = void> = (
  userId: UserId,
  pathId: QualificationPathId,
) => Effect.Effect<A, InfrastructureError>

export class PathAssignments extends Context.Service<
  PathAssignments,
  {
    readonly lockForShare: OnAssignment
    readonly lockForUpdate: OnAssignment
    readonly advanceVersion: OnAssignment<UserQualificationPathVersion>
  }
>()('backend/preparation/PathAssignments') {
  static readonly layer = Layer.effect(
    PathAssignments,
    Effect.gen(function* () {
      const assignmentRepository = yield* AssignmentRepository

      return PathAssignments.of({
        lockForShare: Effect.fn('Preparation.PathAssignments.lockForShare')((userId, pathId) =>
          assignmentRepository.lockForShare(userId, pathId),
        ),
        lockForUpdate: Effect.fn('Preparation.PathAssignments.lockForUpdate')((userId, pathId) =>
          assignmentRepository.lockForUpdate(userId, pathId),
        ),
        advanceVersion: Effect.fn('Preparation.PathAssignments.advanceVersion')((userId, pathId) =>
          assignmentRepository.advanceVersion(userId, pathId),
        ),
      })
    }),
  )
}
