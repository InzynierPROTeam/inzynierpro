import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

type Input = {
  readonly actorId: UserId
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('MockExams.GetManagedExamBlueprintsQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess
  const examBlueprintReader = yield* ExamBlueprintReader

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  return yield* examBlueprintReader.managedPage(input.page)
})
