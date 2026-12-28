import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { type FragmentFilter, ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly filter: FragmentFilter
}

export const execute = Effect.fn('ContentCatalogue.SearchFragmentsQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const referenceCatalogueReader = yield* ReferenceCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  return yield* referenceCatalogueReader.fragments(filter)
})
