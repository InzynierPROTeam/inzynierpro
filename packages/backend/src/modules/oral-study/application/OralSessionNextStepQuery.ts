import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  favoritesStudySession,
  regularStudySession,
  reviewNextStep,
  reviewStudySession,
  continueStudyNextStep,
  startStudyNextStep,
} from '@inzpro/domain/modules/learning/study-session'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { findOralReviewPreview } from '~backend/modules/oral-study/application/OralReviewPreviewQuery.js'
import { findOralSessionPreview } from '~backend/modules/oral-study/application/OralSessionPreviewQuery.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { wholePathFilter } from '~backend/modules/oral-study/domain/OralQuestionScopeRules.js'
import { defaultOralReviewQuestionCount } from '~backend/modules/oral-study/domain/OralReviewSessionRules.js'
import type { OralSessionNextStep } from '~backend/modules/oral-study/domain/OralSessionNextStepModel.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const getOralSessionNextStep = Effect.fn('Study.getOralSessionNextStep')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
) {
  const { districtChamber } = yield* PreparationAccess.use(access =>
    access.require(userId, pathId, { part: oralExamAccess }),
  )

  const districtChamberId = Option.map(districtChamber, ({ id }) => id)
  const oralStudyReader = yield* OralStudyReader
  const session = yield* oralStudyReader.session(userId, pathId, sessionId)

  if (Option.isNone(session)) {
    return Option.none<OralSessionNextStep>()
  }

  const scopes =
    session.value.kind === reviewStudySession && Option.isSome(session.value.categoryId)
      ? [session.value.categoryId, Option.none()]
      : [Option.none()]

  for (const scope of scopes) {
    const review = yield* findOralReviewPreview(
      userId,
      pathId,
      scope,
      wholePathFilter,
      districtChamberId,
    )

    if (
      session.value.kind !== favoritesStudySession &&
      Option.isSome(review) &&
      (session.value.kind === reviewStudySession
        ? review.value.queue.dueCount > 0
        : review.value.queue.dueCount >= defaultOralReviewQuestionCount)
    ) {
      return Option.some<OralSessionNextStep>({
        type: reviewNextStep,
        category: Option.map(review.value.category, ({ id, name }) => ({ id, name })),
        dueQuestionCount: review.value.queue.dueCount,
      })
    }
  }

  const unfinished = yield* oralStudyReader.latestUnfinishedSession(userId, pathId)

  if (Option.isSome(unfinished)) {
    return Option.some<OralSessionNextStep>({
      type: continueStudyNextStep,
      session: unfinished.value,
    })
  }

  const fromCategoryId =
    session.value.kind === regularStudySession
      ? session.value.categoryId
      : Option.flatMap(
          yield* oralStudyReader.latestSession(userId, pathId, Option.none()),
          latest => latest.categoryId,
        )

  const preview = yield* findOralSessionPreview(
    userId,
    pathId,
    Option.none(),
    fromCategoryId,
    wholePathFilter,
    districtChamberId,
  )

  return Option.map(preview, (next): OralSessionNextStep => ({
    type: startStudyNextStep,
    preview: next,
  }))
})
