import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  continueStudyNextStep,
  regularStudySession,
  reviewNextStep,
  reviewStudySession,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import { type OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { studyMomentAt, suggestedReviewScope } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import * as OralQuestionScopePolicy from '../../domain/OralQuestionScopePolicy.js'
import type { SessionNextStep } from '../../domain/session/SessionNextStep.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { ReviewQueueReader } from '../ports/ReviewQueueReader.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import { readSessionPreview } from './SessionPreviewReading.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
}

export const execute = Effect.fn('OralStudy.GetSessionNextStepQuery.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const preparationAccess = yield* PreparationAccess

  const { districtChamber } = yield* preparationAccess.require(userId, pathId, {
    part: oralExamAccess,
  })

  const districtChamberId = Option.map(districtChamber, ({ id }) => id)
  const studySessionReader = yield* StudySessionReader
  const reviewQueueReader = yield* ReviewQueueReader
  const found = yield* studySessionReader.find({ userId, pathId, sessionId })

  if (Option.isNone(found)) {
    return Option.none<SessionNextStep>()
  }

  const session = found.value
  const moment = studyMomentAt(yield* DateTime.now)

  const pathQueue = yield* reviewQueueReader.queue(
    userId,
    pathId,
    Option.none(),
    moment,
    Option.none(),
  )

  const scopeQueue =
    session.kind === reviewStudySession && Option.isSome(session.categoryId)
      ? yield* reviewQueueReader.queue(userId, pathId, session.categoryId, moment, Option.none())
      : pathQueue

  const review = suggestedReviewScope(
    { kind: session.kind, scope: session.categoryId },
    { scope: scopeQueue.dueCount, path: pathQueue.dueCount },
    SessionSettingsPolicy.defaultReviewQuestionCount,
  )

  if (Option.isSome(review)) {
    const inCategory = Option.isSome(review.value)

    return Option.some<SessionNextStep>({
      type: reviewNextStep,
      category: inCategory
        ? Option.all({ id: session.categoryId, name: session.categoryName })
        : Option.none(),
      dueQuestionCount: inCategory ? scopeQueue.dueCount : pathQueue.dueCount,
    })
  }

  const unfinished = yield* studySessionReader.latestUnfinished(userId, pathId, regularStudySession)

  if (Option.isSome(unfinished)) {
    return Option.some<SessionNextStep>({ type: continueStudyNextStep, session: unfinished.value })
  }

  const fromCategoryId =
    session.kind === regularStudySession
      ? session.categoryId
      : Option.flatMap(
          yield* studySessionReader.latest(userId, pathId, regularStudySession, Option.none()),
          latest => latest.categoryId,
        )

  const preview = yield* readSessionPreview(userId, pathId, Option.none(), fromCategoryId, {
    filter: OralQuestionScopePolicy.wholePathFilter,
    districtChamberId,
  })

  return Option.map(preview, (next): SessionNextStep => ({
    type: startStudyNextStep,
    preview: next,
  }))
})
