import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { PathReader } from './ports/PathReader.js'
import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('Preparation.GetGoalHistoryQuery.execute')(function* ({
  userId,
  pathId,
  page,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  const pathReader = yield* PathReader

  yield* preparationAccess.require(userId, pathId)

  return yield* pathReader.goalHistory(userId, pathId, page)
})
