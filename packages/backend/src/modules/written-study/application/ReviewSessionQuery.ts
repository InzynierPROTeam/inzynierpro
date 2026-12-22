import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { reviewStudySession } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'

export const getReviewSession = Effect.fn('Study.getReviewSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  documentId: Option.Option<ReferenceDocumentId>,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const studyReader = yield* StudyReader

  return yield* studyReader.unfinishedSession(userId, pathId, reviewStudySession, documentId)
})
