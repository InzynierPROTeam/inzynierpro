import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChecklistHeader, ChecklistMark } from '../../domain/QualificationChecklist.js'

export class ChecklistRepository extends Context.Service<
  ChecklistRepository,
  {
    readonly add: (
      userId: UserId,
      pathId: QualificationPathId,
      checklist: Omit<ChecklistHeader, 'id'>,
    ) => Effect.Effect<ChecklistHeader, InfrastructureError>
    readonly addMarks: (
      userId: UserId,
      pathId: QualificationPathId,
      marks: ReadonlyArray<ChecklistMark>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/preparation/ChecklistRepository') {}
