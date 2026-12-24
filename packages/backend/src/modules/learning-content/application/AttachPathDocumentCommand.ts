import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'

import { LearningContentRepository } from './LearningContentRepository.js'

export const attachPathDocument = Effect.fn('LearningContent.attachPathDocument')(function* (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* qualificationPaths.lockExclusive(pathId)
      const position = yield* learningContentRepository.nextDocumentPosition(pathId)
      yield* learningContentRepository.attachDocument(pathId, documentId, position)
    }),
  )
})
