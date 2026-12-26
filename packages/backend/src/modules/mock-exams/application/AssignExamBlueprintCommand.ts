import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { assignExamBlueprintOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'

type Input = {
  readonly actorId: UserId
  readonly blueprintId: ExamBlueprintId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('MockExams.AssignExamBlueprintCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const examBlueprintPublication = yield* ExamBlueprintPublication

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      examBlueprintPublication.assign(input.blueprintId, input.pathId),
      () => ({ operation: assignExamBlueprintOperation, resourceId: input.blueprintId }),
    ),
  )
})
