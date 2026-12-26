import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import type { CataloguePageRequest } from '../ports/CatalogueReader.js'
import { OralCatalogueReader } from '../ports/OralCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly page: CataloguePageRequest
}

export const execute = Effect.fn('ContentCatalogue.ListOralStructureChangesQuery.execute')(
  function* ({ actorId, questionId, page }: Input) {
    const staffAccess = yield* StaffAccess
    const oralCatalogueReader = yield* OralCatalogueReader

    yield* staffAccess.requireContentAccess(actorId)

    return yield* oralCatalogueReader.structureChanges(questionId, page)
  },
)
