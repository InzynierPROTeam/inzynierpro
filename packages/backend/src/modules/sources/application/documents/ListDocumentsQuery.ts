import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, type Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { SourceReader } from '../ports/SourceReader.js'

type Input = {
  readonly actorId: UserId
  readonly page: OffsetPageRequest<never>
  readonly search: Option.Option<string>
}

export const execute = Effect.fn('Sources.ListDocumentsQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const sourceReader = yield* SourceReader

  return yield* sourceReader.list(input.page, input.search)
})
