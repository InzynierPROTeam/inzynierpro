import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewExamGoal } from '../../domain/LearnerPath.js'

type OnAssignment<A = void> = (
  userId: UserId,
  pathId: QualificationPathId,
) => Effect.Effect<A, InfrastructureError>

export class AssignmentRepository extends Context.Service<
  AssignmentRepository,
  {
    readonly lockForShare: OnAssignment
    readonly lockForUpdate: OnAssignment
    readonly lockAll: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly add: (
      userId: UserId,
      pathId: QualificationPathId,
      accessScope: ExamAccessScope,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addGoal: (
      userId: UserId,
      pathId: QualificationPathId,
      goal: NewExamGoal,
    ) => Effect.Effect<void, InfrastructureError>
    readonly archive: (
      userId: UserId,
      pathId: QualificationPathId,
      archivedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly restore: OnAssignment
    readonly setAccessScope: (
      userId: UserId,
      pathId: QualificationPathId,
      accessScope: ExamAccessScope,
    ) => Effect.Effect<void, InfrastructureError>
    readonly setDistrictChamber: (
      userId: UserId,
      pathId: QualificationPathId,
      districtChamberId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly advanceVersion: OnAssignment<UserQualificationPathVersion>
    readonly deleteAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/preparation/AssignmentRepository') {}
