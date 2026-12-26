import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import type { CataloguePageRequest } from '../ports/CatalogueReader.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: WrittenQuestionId
  readonly page: CataloguePageRequest
}

export const execute = Effect.fn('ContentCatalogue.ListWrittenPathChangesQuery.execute')(
  function* ({ actorId, questionId, page }: Input) {
    const staffAccess = yield* StaffAccess
    const writtenCatalogueReader = yield* WrittenCatalogueReader

    yield* staffAccess.requireContentAccess(actorId)

    return yield* writtenCatalogueReader.pathChanges(questionId, page)
  },
)
