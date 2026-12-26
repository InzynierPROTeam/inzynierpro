import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import type { CataloguePageRequest } from '../ports/CatalogueReader.js'
import { type OralCatalogueFilter, OralCatalogueReader } from '../ports/OralCatalogueReader.js'

type OralQuestionFilter = CataloguePageRequest &
  Omit<OralCatalogueFilter, 'sortBy' | 'sortDirection'>

type Input = {
  readonly actorId: UserId
  readonly filter: OralQuestionFilter
}

export const execute = Effect.fn('ContentCatalogue.ListOralQuestionsQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const oralCatalogueReader = yield* OralCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  const order = filter.categoryId ? ({ sortBy: 'position', sortDirection: 'asc' } as const) : {}

  return yield* oralCatalogueReader.questions({ ...filter, ...order })
})
