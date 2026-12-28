import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

import { GuidelinesReader } from '../ports/GuidelinesReader.js'

type Input = {
  readonly actorId: UserId
  readonly page: OffsetPageRequest<never>
}

export const execute = Effect.fn('EditorialWork.ListGuidelinesVersionsQuery.execute')(function* ({
  actorId,
  page,
}: Input) {
  const staffAccess = yield* StaffAccess
  const guidelinesReader = yield* GuidelinesReader

  yield* staffAccess.requireContentAccess(actorId)

  return yield* guidelinesReader.findPage(page)
})
