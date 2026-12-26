import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { publishExamBlueprintVersionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ExamBlueprintDraft } from '../domain/ExamBlueprint.js'
import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'
import { ExamBlueprintNotFound } from './MockExamApplicationErrors.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'

type Input = {
  readonly actorId: UserId
  readonly blueprintId: ExamBlueprintId
  readonly draft: ExamBlueprintDraft
}

export const execute = Effect.fn('MockExams.PublishExamBlueprintVersionCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const examBlueprintPublication = yield* ExamBlueprintPublication
  const examBlueprintRepository = yield* ExamBlueprintRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        if (Option.isNone(yield* examBlueprintRepository.latest(input.blueprintId))) {
          return yield* new ExamBlueprintNotFound()
        }

        const version = yield* examBlueprintPublication.publishVersion(
          input.blueprintId,
          input.draft,
        )

        return { id: input.blueprintId, version }
      }),
      () => ({ operation: publishExamBlueprintVersionOperation, resourceId: input.blueprintId }),
    ),
  )
})
