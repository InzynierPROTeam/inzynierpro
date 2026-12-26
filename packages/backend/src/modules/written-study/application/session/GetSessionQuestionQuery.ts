import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { StudySessionReader } from '../ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
  readonly position: SessionQuestionPosition
}

export const execute = Effect.fn('WrittenStudy.GetSessionQuestionQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })
  const studySessionReader = yield* StudySessionReader

  return yield* studySessionReader.question({ userId, pathId, sessionId }, position)
})
