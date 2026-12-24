import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { readSessionPreview } from './SessionPreviewReading.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
  readonly fromDocumentId: Option.Option<ReferenceDocumentId>
}

export const execute = Effect.fn('GetSessionPreviewQuery.execute')(function* ({
  userId,
  pathId,
  documentId,
  fromDocumentId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

  return yield* readSessionPreview(userId, pathId, documentId, fromDocumentId)
})
