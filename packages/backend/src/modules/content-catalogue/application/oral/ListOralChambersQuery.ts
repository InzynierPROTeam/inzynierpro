import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { type OralChamberFilter, OralCatalogueReader } from '../ports/OralCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly filter: OralChamberFilter
}

export const execute = Effect.fn('ContentCatalogue.ListOralChambersQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const oralCatalogueReader = yield* OralCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  return yield* oralCatalogueReader.chambers(filter)
})
