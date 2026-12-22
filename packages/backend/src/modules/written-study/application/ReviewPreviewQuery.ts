import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/domain/StudyDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import type { ReviewPreview } from '~backend/modules/written-study/domain/ReviewSessionModel.js'
import { reviewSessionSettings } from '~backend/modules/written-study/domain/ReviewSessionRules.js'

export const getReviewPreview = Effect.fn('Study.getReviewPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  documentId: Option.Option<ReferenceDocumentId>,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const studyReader = yield* StudyReader

  const document = yield* Effect.transposeOption(
    Option.map(documentId, id => studyReader.pathDocument(pathId, id)),
  )

  if (Option.isSome(document) && Option.isNone(document.value)) {
    return Option.none()
  }

  const queue = yield* studyReader.reviewQueue(
    userId,
    pathId,
    documentId,
    studyMomentAt(yield* DateTime.now),
  )

  return Option.some<ReviewPreview>({
    qualificationPathId: pathId,
    document: Option.flatten(document),
    queue,
    settings: reviewSessionSettings(queue.dueCount),
  })
})
