import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { SessionQuizReader } from '../ports/SessionQuizReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('OralStudy.GetQuizChecksQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
  page,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const sessionQuizReader = yield* SessionQuizReader

  return yield* sessionQuizReader.checks({ userId, pathId, sessionId }, page)
})
