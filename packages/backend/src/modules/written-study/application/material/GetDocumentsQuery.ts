import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('WrittenStudy.GetDocumentsQuery.execute')(function* ({
  userId,
  pathId,
  page,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader

  const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

  return yield* studyMaterialReader.documents(userId, pathId, round, page)
})
