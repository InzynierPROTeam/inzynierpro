import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  continueStudyNextStep,
  regularStudySession,
  reviewNextStep,
  reviewStudySession,
  startStudyNextStep,
  type StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/domain/StudyDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { getSessionPreview } from '~backend/modules/written-study/application/SessionPreviewQuery.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import type { SessionNextStep } from '~backend/modules/written-study/domain/SessionNextStepModel.js'
import { suggestedReview } from '~backend/modules/written-study/domain/SessionNextStepRules.js'

export const getSessionNextStep = Effect.fn('Study.getSessionNextStep')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: StudySessionId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const studyReader = yield* StudyReader
  const found = yield* studyReader.session(userId, pathId, sessionId)

  if (Option.isNone(found)) {
    return Option.none<SessionNextStep>()
  }

  const session = found.value
  const moment = studyMomentAt(yield* DateTime.now)
  const pathQueue = yield* studyReader.reviewQueue(userId, pathId, Option.none(), moment)

  const scopeQueue =
    session.kind === reviewStudySession && Option.isSome(session.documentId)
      ? yield* studyReader.reviewQueue(userId, pathId, session.documentId, moment)
      : pathQueue

  const review = suggestedReview(session, { scope: scopeQueue.dueCount, path: pathQueue.dueCount })

  if (Option.isSome(review)) {
    const inDocument = Option.isSome(review.value.documentId)

    return Option.some<SessionNextStep>({
      type: reviewNextStep,
      document: inDocument
        ? Option.all({
            id: session.documentId,
            abbreviation: session.documentAbbreviation,
            title: session.documentTitle,
          })
        : Option.none(),
      dueCount: inDocument ? scopeQueue.dueCount : pathQueue.dueCount,
    })
  }

  const unfinished = yield* studyReader.latestUnfinishedSession(userId, pathId)

  if (Option.isSome(unfinished)) {
    return Option.some<SessionNextStep>({ type: continueStudyNextStep, session: unfinished.value })
  }

  const fromDocumentId =
    session.kind === regularStudySession
      ? session.documentId
      : Option.flatMap(
          yield* studyReader.latestSession(userId, pathId, Option.none()),
          latest => latest.documentId,
        )

  const preview = yield* getSessionPreview(userId, pathId, Option.none(), fromDocumentId)

  return Option.map(preview, (next): SessionNextStep => ({
    type: startStudyNextStep,
    preview: next,
  }))
})
