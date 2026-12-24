import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import type { SessionQuestionResult } from '../domain/StudySession.js'
import { StudySessionReader } from './ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('GetSessionResultsQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
  page,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studySessionReader = yield* StudySessionReader
  const key = { userId, pathId, sessionId }
  const session = yield* studySessionReader.find(key)

  if (Option.isNone(session) || Option.isNone(session.value.endedAt)) {
    const data: ReadonlyArray<SessionQuestionResult> = []

    return { data, meta: { hasMore: false } }
  }

  return yield* studySessionReader.results(key, page)
})
