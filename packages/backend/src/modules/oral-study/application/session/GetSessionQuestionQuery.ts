import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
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
  readonly position: SessionQuestionPosition
}

export const execute = Effect.fn('OralStudy.GetSessionQuestionQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
}: Input) {
  const preparationAccess = yield* PreparationAccess

  const { districtChamber } = yield* preparationAccess.require(userId, pathId, {
    part: oralExamAccess,
  })

  const studySessionReader = yield* StudySessionReader

  return yield* studySessionReader.question(
    { userId, pathId, sessionId },
    position,
    Option.map(districtChamber, ({ id }) => id),
  )
})
