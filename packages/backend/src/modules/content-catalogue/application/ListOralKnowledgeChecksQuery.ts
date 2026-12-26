import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import type { CataloguePageRequest } from './ports/CatalogueReader.js'
import { KnowledgeCheckCatalogueReader } from './ports/KnowledgeCheckCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly page: CataloguePageRequest
}

export const execute = Effect.fn('ContentCatalogue.ListOralKnowledgeChecksQuery.execute')(
  function* ({ actorId, questionId, page }: Input) {
    const staffAccess = yield* StaffAccess
    const knowledgeCheckCatalogueReader = yield* KnowledgeCheckCatalogueReader

    yield* staffAccess.requireContentAccess(actorId)

    return yield* knowledgeCheckCatalogueReader.questionChecks(questionId, page)
  },
)
