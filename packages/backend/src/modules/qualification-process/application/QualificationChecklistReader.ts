import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type {
  ArchivedChecklistHeader,
  ChecklistHeader,
  ChecklistItem,
  ChecklistTick,
} from '~backend/modules/qualification-process/domain/ChecklistModel.js'

import type { QualificationProcessReadError } from './Errors.js'

export class QualificationChecklistReader extends Context.Service<
  QualificationChecklistReader,
  {
    readonly latestChecklist: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<ChecklistHeader>, QualificationProcessReadError>
    readonly items: (
      generalChamberId: GeneralChamberId,
    ) => Effect.Effect<ReadonlyArray<ChecklistItem>, QualificationProcessReadError>
    readonly ticks: (
      checklistIds: ReadonlyArray<UserQualificationChecklistId>,
    ) => Effect.Effect<ReadonlyArray<ChecklistTick>, QualificationProcessReadError>
    readonly archivedChecklists: (
      userId: UserId,
      pathId: QualificationPathId,
      current: Option.Option<UserQualificationChecklistId>,
      page: CursorPageRequest,
    ) => Effect.Effect<
      CursorPage<ArchivedChecklistHeader>,
      QualificationProcessReadError | InvalidCursor
    >
  }
>()('api/modules/qualification-process/QualificationChecklistReader') {}
