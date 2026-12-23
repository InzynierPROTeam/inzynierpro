import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'

import { requireExamAccess } from './ExamAccess.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

export const execute = Effect.fn('GetMockExamHistoryQuery.execute')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  page: CursorPageRequest,
) {
  const mockExamAttemptReader = yield* MockExamAttemptReader

  yield* requireExamAccess(userId, pathId)

  return yield* mockExamAttemptReader.history(userId, pathId, page)
})
