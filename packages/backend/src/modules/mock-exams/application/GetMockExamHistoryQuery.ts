import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('GetMockExamHistoryQuery.execute')(function* ({
  userId,
  pathId,
  page,
}: Input) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

  return yield* mockExamAttemptReader.history(userId, pathId, page)
})
