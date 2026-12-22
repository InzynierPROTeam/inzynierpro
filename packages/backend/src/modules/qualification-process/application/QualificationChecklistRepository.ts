import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, type DateTime, type Effect } from 'effect'
import type {
  ChecklistHeader,
  ChecklistSequence,
} from '~backend/modules/qualification-process/domain/ChecklistModel.js'

import type { QualificationProcessWriteError } from './Errors.js'

export type ChecklistMark = {
  readonly checklistId: UserQualificationChecklistId
  readonly itemId: ChecklistItemId
  readonly isTicked: boolean
  readonly changedAt: DateTime.Utc
}

export class QualificationChecklistRepository extends Context.Service<
  QualificationChecklistRepository,
  {
    readonly createChecklist: (
      userId: UserId,
      pathId: QualificationPathId,
      checklist: {
        readonly sequence: ChecklistSequence
        readonly examSessionId: ExamSessionId
        readonly createdAt: DateTime.Utc
      },
    ) => Effect.Effect<ChecklistHeader, QualificationProcessWriteError>
    readonly recordMark: (
      userId: UserId,
      pathId: QualificationPathId,
      mark: ChecklistMark,
    ) => Effect.Effect<void, QualificationProcessWriteError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, QualificationProcessWriteError>
  }
>()('api/modules/qualification-process/QualificationChecklistRepository') {}
