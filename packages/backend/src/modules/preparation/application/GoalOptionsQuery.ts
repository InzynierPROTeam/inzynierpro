import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'

import { requirePathAccess } from './PathAccessPolicy.js'

export const getGoalOptions = Effect.fn('Preparation.getGoalOptions')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  const assignment = yield* requirePathAccess(userId, pathId)
  const examCalendarReader = yield* ExamCalendarReader

  return yield* examCalendarReader.sessionsForPath(pathId, assignment.accessScope, page)
})
