import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import type { CataloguePageRequest } from './ports/CatalogueReader.js'
import {
  type KnowledgeCheckKey,
  KnowledgeCheckCatalogueReader,
} from './ports/KnowledgeCheckCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly check: KnowledgeCheckKey
  readonly page: CataloguePageRequest
}

export const execute = Effect.fn('ContentCatalogue.ListKnowledgeCheckRevisionsQuery.execute')(
  function* ({ actorId, check, page }: Input) {
    const staffAccess = yield* StaffAccess
    const knowledgeCheckCatalogueReader = yield* KnowledgeCheckCatalogueReader

    yield* staffAccess.requireContentAccess(actorId)

    return yield* knowledgeCheckCatalogueReader.publishedRevisions(check, page)
  },
)
