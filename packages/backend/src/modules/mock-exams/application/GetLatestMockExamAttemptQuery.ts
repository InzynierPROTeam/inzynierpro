import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { readAttemptView } from './AttemptView.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('GetLatestMockExamAttemptQuery.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const mockExamAttemptReader = yield* MockExamAttemptReader
  const preparationAccessService = yield* PreparationAccessService

  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })

  const latestId = yield* mockExamAttemptReader.latestId(userId, pathId)

  return Option.isSome(latestId)
    ? yield* readAttemptView({ userId, pathId, attemptId: latestId.value })
    : Option.none()
})
