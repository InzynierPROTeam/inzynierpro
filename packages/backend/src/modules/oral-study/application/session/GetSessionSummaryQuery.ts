import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { StudySessionReader } from '../ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
}

export const execute = Effect.fn('OralStudy.GetSessionSummaryQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const studySessionReader = yield* StudySessionReader
  const session = yield* studySessionReader.find({ userId, pathId, sessionId })

  if (Option.isNone(session) || Option.isNone(session.value.endedAt)) {
    return Option.none()
  }

  const result = yield* studySessionReader.resultCounts(sessionId)

  return Option.some({ session: session.value, result })
})
