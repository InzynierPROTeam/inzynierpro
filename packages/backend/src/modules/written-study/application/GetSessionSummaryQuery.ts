import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { StudySessionReader } from './ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
}

export const execute = Effect.fn('GetSessionSummaryQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studySessionReader = yield* StudySessionReader
  const session = yield* studySessionReader.find({ userId, pathId, sessionId })

  if (Option.isNone(session) || Option.isNone(session.value.endedAt)) {
    return Option.none()
  }

  const result = yield* studySessionReader.resultCounts(sessionId)

  return Option.some({ session: session.value, result })
})
