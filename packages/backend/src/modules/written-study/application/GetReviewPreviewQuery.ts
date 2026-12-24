import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option, DateTime } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import type { ReviewPreview } from '../domain/SessionPreview.js'
import * as SessionSettingsPolicy from '../domain/SessionSettingsPolicy.js'
import { ReviewQueueReader } from './ports/ReviewQueueReader.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
}

export const execute = Effect.fn('GetReviewPreviewQuery.execute')(function* ({
  userId,
  pathId,
  documentId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader
  const reviewQueueReader = yield* ReviewQueueReader

  const document = yield* Effect.transposeOption(
    Option.map(documentId, id => studyMaterialReader.pathDocument(pathId, id)),
  )

  if (Option.isSome(document) && Option.isNone(document.value)) {
    return Option.none()
  }

  const queue = yield* reviewQueueReader.queue(
    userId,
    pathId,
    documentId,
    studyMomentAt(yield* DateTime.now),
  )

  return Option.some<ReviewPreview>({
    qualificationPathId: pathId,
    document: Option.flatten(document),
    queue,
    settings: SessionSettingsPolicy.reviewSessionSettings(queue.dueCount),
  })
})
