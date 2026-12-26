import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: WrittenQuestionId
  readonly revisionId: QuestionRevisionId
}

export const execute = Effect.fn('ContentCatalogue.GetWrittenRevisionQuery.execute')(function* ({
  actorId,
  questionId,
  revisionId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const writtenCatalogueReader = yield* WrittenCatalogueReader

  yield* staffAccess.requireContentAccess(actorId)

  const found = yield* writtenCatalogueReader.revision(questionId, revisionId)

  if (Option.isNone(found)) {
    return yield* new CatalogueQuestionNotFound()
  }

  return found.value
})
