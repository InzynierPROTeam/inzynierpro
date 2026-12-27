import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { toPackageCandidate } from '../../domain/DocumentPackageRules.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Sources.ListPackageCandidatesQuery.execute')(function* (
  input: Input,
) {
  const preparationAccess = yield* PreparationAccess

  yield* preparationAccess.require(input.userId, input.pathId)

  const referenceDocumentReader = yield* ReferenceDocumentReader
  const documents = yield* referenceDocumentReader.packageDocuments(input.userId, input.pathId)

  return documents.map(toPackageCandidate)
})
