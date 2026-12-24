import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('GetDocumentsQuery.execute')(function* ({
  userId,
  pathId,
  page,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader

  const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

  return yield* studyMaterialReader.documents(userId, pathId, round, page)
})
