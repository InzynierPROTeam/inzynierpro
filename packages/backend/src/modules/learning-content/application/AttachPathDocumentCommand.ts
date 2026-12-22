import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { PathLockService } from '~backend/modules/qualification-paths/application/PathLockService.js'

import { LearningContentRepository } from './LearningContentRepository.js'

export const attachPathDocument = Effect.fn('LearningContent.attachPathDocument')(function* (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const pathLockService = yield* PathLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* pathLockService.lockExclusively(pathId)
      const position = yield* learningContentRepository.nextDocumentPosition(pathId)
      yield* learningContentRepository.attachDocument(pathId, documentId, position)
    }),
  )
})
