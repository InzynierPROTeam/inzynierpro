import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import type { OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { SourceReader } from '../ports/SourceReader.js'

type Input = {
  readonly actorId: UserId
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('Sources.ListDocumentsQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const sourceReader = yield* SourceReader

  return yield* sourceReader.list(input.page)
})
