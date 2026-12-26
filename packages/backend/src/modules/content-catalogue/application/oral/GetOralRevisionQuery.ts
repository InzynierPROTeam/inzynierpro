import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { OralCatalogueReader } from '../ports/OralCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly revisionId: OralRevisionId
}

export const execute = Effect.fn('ContentCatalogue.GetOralRevisionQuery.execute')(function* ({
  actorId,
  questionId,
  revisionId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const oralCatalogueReader = yield* OralCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  const found = yield* oralCatalogueReader.revision(questionId, revisionId)

  if (Option.isNone(found)) {
    return yield* new CatalogueQuestionNotFound()
  }

  return found.value
})
