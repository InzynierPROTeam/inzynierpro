import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ArchivedChecklistHeader,
  ChecklistHeader,
  ChecklistTick,
} from '../../domain/QualificationChecklist.js'

export class ChecklistReader extends Context.Service<
  ChecklistReader,
  {
    readonly latest: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<ChecklistHeader>, InfrastructureError>
    readonly ticks: (
      checklistIds: ReadonlyArray<UserQualificationChecklistId>,
    ) => Effect.Effect<ReadonlyArray<ChecklistTick>, InfrastructureError>
    readonly archived: (
      userId: UserId,
      pathId: QualificationPathId,
      current: Option.Option<UserQualificationChecklistId>,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ArchivedChecklistHeader>, InfrastructureError | InvalidCursor>
  }
>()('backend/preparation/ChecklistReader') {}
