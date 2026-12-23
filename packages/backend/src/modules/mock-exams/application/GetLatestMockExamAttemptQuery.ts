import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'

import { readAttemptView } from './AttemptView.js'
import { requireExamAccess } from './ExamAccess.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

export const execute = Effect.fn('GetLatestMockExamAttemptQuery.execute')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const mockExamAttemptReader = yield* MockExamAttemptReader

  yield* requireExamAccess(userId, pathId)

  const latestId = yield* mockExamAttemptReader.latestId(userId, pathId)

  return Option.isSome(latestId)
    ? yield* readAttemptView({ userId, pathId, attemptId: latestId.value })
    : Option.none()
})
