import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { publishExamBlueprintOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ExamBlueprintDraft } from '../domain/ExamBlueprint.js'
import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'

type Input = {
  readonly actorId: UserId
  readonly draft: ExamBlueprintDraft
}

export const execute = Effect.fn('MockExams.PublishExamBlueprintCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const examBlueprintPublication = yield* ExamBlueprintPublication
  const examBlueprintRepository = yield* ExamBlueprintRepository
  const id = yield* examBlueprintRepository.nextId

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      examBlueprintPublication
        .publishVersion(id, input.draft)
        .pipe(Effect.map(version => ({ id, version }))),
      () => ({ operation: publishExamBlueprintOperation, resourceId: id }),
    ),
  )
})
