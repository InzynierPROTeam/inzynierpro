import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { ExamCalendar } from '~backend/modules/qualifications/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('Preparation.GetGoalOptionsQuery.execute')(function* ({
  userId,
  pathId,
  page,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  const examCalendar = yield* ExamCalendar
  const path = yield* preparationAccess.require(userId, pathId)

  return yield* examCalendar.sessionsForPath(pathId, path.accessScope, page)
})
