import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import type { SessionQuizState } from '../../domain/quiz/SessionQuiz.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
}

export const execute = Effect.fn('OralStudy.GetSessionQuizQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const studySessionReader = yield* StudySessionReader
  const sessionQuizReader = yield* SessionQuizReader
  const key = { userId, pathId, sessionId }
  const session = yield* studySessionReader.find(key)

  if (Option.isNone(session)) {
    return Option.none<SessionQuizState>()
  }

  const quiz = yield* sessionQuizReader.quiz(key)

  const availableFormats =
    Option.isNone(quiz) && Option.isSome(session.value.endedAt)
      ? yield* sessionQuizReader.availableFormats(sessionId)
      : []

  return Option.some<SessionQuizState>({ quiz, availableFormats })
})
