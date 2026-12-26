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
import { studyMomentAt, suggestedReviewScope } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import type { SessionNextStep } from '../../domain/session/SessionNextStep.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { ReviewQueueReader } from '../ports/ReviewQueueReader.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import { readSessionPreview } from './SessionPreviewReading.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
}

export const execute = Effect.fn('WrittenStudy.GetSessionNextStepQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })
  const studySessionReader = yield* StudySessionReader
  const reviewQueueReader = yield* ReviewQueueReader
  const found = yield* studySessionReader.find({ userId, pathId, sessionId })

  if (Option.isNone(found)) {
    return Option.none<SessionNextStep>()
  }

  const session = found.value
  const moment = studyMomentAt(yield* DateTime.now)
  const pathQueue = yield* reviewQueueReader.queue(userId, pathId, Option.none(), moment)

  const scopeQueue =
    session.kind === reviewStudySession && Option.isSome(session.documentId)
      ? yield* reviewQueueReader.queue(userId, pathId, session.documentId, moment)
      : pathQueue

  const review = suggestedReviewScope(
    { kind: session.kind, scope: session.documentId },
    { scope: scopeQueue.dueCount, path: pathQueue.dueCount },
    SessionSettingsPolicy.defaultReviewQuestionCount,
  )

  if (Option.isSome(review)) {
    const inDocument = Option.isSome(review.value)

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

  const unfinished = yield* studySessionReader.latestUnfinished(userId, pathId, regularStudySession)

  if (Option.isSome(unfinished)) {
    return Option.some<SessionNextStep>({ type: continueStudyNextStep, session: unfinished.value })
  }

  const fromDocumentId =
    session.kind === regularStudySession
      ? session.documentId
      : Option.flatMap(
          yield* studySessionReader.latest(userId, pathId, regularStudySession, Option.none()),
          latest => latest.documentId,
        )

  const preview = yield* readSessionPreview(userId, pathId, Option.none(), fromDocumentId)

  return Option.map(preview, (next): SessionNextStep => ({
    type: startStudyNextStep,
    preview: next,
  }))
})
