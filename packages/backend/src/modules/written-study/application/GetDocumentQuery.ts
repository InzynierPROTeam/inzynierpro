import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudyDocumentNotFound } from './WrittenStudyErrors.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
}

export const execute = Effect.fn('GetDocumentQuery.execute')(function* ({
  userId,
  pathId,
  documentId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader
  const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))
  const document = yield* studyMaterialReader.document(userId, pathId, round, documentId)

  if (Option.isNone(document)) {
    return yield* new StudyDocumentNotFound()
  }

  return { document: document.value }
})
