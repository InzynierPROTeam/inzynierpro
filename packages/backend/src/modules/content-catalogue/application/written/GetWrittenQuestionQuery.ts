import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: WrittenQuestionId
}

export const execute = Effect.fn('ContentCatalogue.GetWrittenQuestionQuery.execute')(function* ({
  actorId,
  questionId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const writtenCatalogueReader = yield* WrittenCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  const found = yield* writtenCatalogueReader.question(questionId)

  if (Option.isNone(found)) {
    return yield* new CatalogueQuestionNotFound()
  }

  return found.value
})
