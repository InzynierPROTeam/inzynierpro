import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'

export const getSessionResults = Effect.fn('Study.getSessionResults')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: StudySessionId,
  page: CursorPageRequest,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const studyReader = yield* StudyReader
  const session = yield* studyReader.session(userId, pathId, sessionId)

  if (Option.isNone(session) || Option.isNone(session.value.endedAt)) {
    return { data: [], meta: { hasMore: false } }
  }

  return yield* studyReader.sessionResults(userId, pathId, sessionId, page)
})
