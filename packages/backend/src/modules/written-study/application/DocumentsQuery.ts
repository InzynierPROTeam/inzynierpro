import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'

export const getDocuments = Effect.fn('Study.getDocuments')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  yield* requirePathAccess(userId, pathId, { part: 'written' })

  const studyReader = yield* StudyReader

  const round = currentLearningRound(yield* studyReader.learningRound(userId, pathId))

  return yield* studyReader.documents(userId, pathId, round, page)
})
