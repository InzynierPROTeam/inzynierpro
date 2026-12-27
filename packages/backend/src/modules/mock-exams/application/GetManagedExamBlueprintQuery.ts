import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { ExamBlueprintNotFound } from './MockExamApplicationErrors.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

type Input = {
  readonly actorId: UserId
  readonly blueprintId: ExamBlueprintId
}

export const execute = Effect.fn('MockExams.GetManagedExamBlueprintQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess
  const examBlueprintReader = yield* ExamBlueprintReader

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const blueprint = yield* examBlueprintReader.managed(input.blueprintId)

  if (Option.isNone(blueprint)) {
    return yield* new ExamBlueprintNotFound()
  }

  return blueprint.value
})
