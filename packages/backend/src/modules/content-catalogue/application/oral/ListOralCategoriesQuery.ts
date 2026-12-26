import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { type OralCategoryFilter, OralCatalogueReader } from '../ports/OralCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly filter: OralCategoryFilter
}

export const execute = Effect.fn('ContentCatalogue.ListOralCategoriesQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const oralCatalogueReader = yield* OralCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  return yield* oralCatalogueReader.categories(filter)
})
