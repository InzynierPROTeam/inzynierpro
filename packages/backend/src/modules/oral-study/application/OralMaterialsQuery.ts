import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const getOralMaterials = Effect.fn('Study.getOralMaterials')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const oralStudyReader = yield* OralStudyReader
  const round = currentLearningRound(yield* oralStudyReader.learningRound(userId, pathId))

  return yield* oralStudyReader.categories(userId, pathId, round, page)
})
