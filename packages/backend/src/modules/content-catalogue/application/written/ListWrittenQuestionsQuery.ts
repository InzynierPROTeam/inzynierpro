import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import {
  type WrittenCatalogueFilter,
  WrittenCatalogueReader,
} from '../ports/WrittenCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly filter: WrittenCatalogueFilter
}

export const execute = Effect.fn('ContentCatalogue.ListWrittenQuestionsQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const writtenCatalogueReader = yield* WrittenCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  return yield* writtenCatalogueReader.questions(filter)
})
