import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { OralSessionQuizReader } from '~backend/modules/oral-study/application/OralSessionQuizReader.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import type { OralSessionQuizState } from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const getOralSessionQuizState = Effect.fn('Study.getOralSessionQuizState')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralStudyReader = yield* OralStudyReader
  const oralSessionQuizReader = yield* OralSessionQuizReader
  const session = yield* oralStudyReader.session(userId, pathId, sessionId)

  if (Option.isNone(session)) {
    return Option.none<OralSessionQuizState>()
  }

  const quiz = yield* oralSessionQuizReader.quiz(userId, pathId, sessionId)

  const availableFormats =
    Option.isNone(quiz) && Option.isSome(session.value.endedAt)
      ? yield* oralSessionQuizReader.availableFormats(sessionId)
      : []

  return Option.some<OralSessionQuizState>({ quiz, availableFormats })
})

export const getOralQuizChecks = Effect.fn('Study.getOralQuizChecks')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
  page: CursorPageRequest,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralSessionQuizReader = yield* OralSessionQuizReader

  return yield* oralSessionQuizReader.checks(userId, pathId, sessionId, page)
})
