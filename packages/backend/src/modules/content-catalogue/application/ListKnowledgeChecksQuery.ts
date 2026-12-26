import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import {
  type KnowledgeCheckCatalogueFilter,
  KnowledgeCheckCatalogueReader,
} from './ports/KnowledgeCheckCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly filter: KnowledgeCheckCatalogueFilter
}

export const execute = Effect.fn('ContentCatalogue.ListKnowledgeChecksQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const knowledgeCheckCatalogueReader = yield* KnowledgeCheckCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  return yield* knowledgeCheckCatalogueReader.checks(filter)
})
