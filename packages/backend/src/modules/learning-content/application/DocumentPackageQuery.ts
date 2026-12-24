import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { toPackageCandidate } from '~backend/modules/learning-content/domain/DocumentPackageRules.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { ReferenceDocumentReader } from './ReferenceDocumentReader.js'

export const getDocumentPackageCandidates = Effect.fn(
  'LearningContent.getDocumentPackageCandidates',
)(function* (userId: UserId, pathId: QualificationPathId) {
  yield* PreparationAccess.use(access => access.require(userId, pathId))

  const referenceDocumentReader = yield* ReferenceDocumentReader
  const documents = yield* referenceDocumentReader.packageDocuments(pathId)

  return documents.map(toPackageCandidate)
})
