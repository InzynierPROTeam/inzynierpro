import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { ReviewScheduler, studyDayOf } from '~backend/modules/learning/public.js'

import * as OralReviewPolicy from '../domain/OralReviewPolicy.js'
import { AnswerStatisticsRepository } from './ports/AnswerStatisticsRepository.js'
import {
  type AssessmentEvidence,
  type OralLearner,
  ReviewHistoryRepository,
  type StoredReviewEvent,
} from './ports/ReviewHistoryRepository.js'

const toReviewEvent = ({ selfAssessment, isCorrect, answeredAt }: StoredReviewEvent) =>
  Option.match(selfAssessment, {
    onNone: () =>
      OralReviewPolicy.ReviewEvent.QuizAnswer({
        isCorrect: Option.contains(isCorrect, true),
        answeredAt,
      }),
    onSome: value =>
      OralReviewPolicy.ReviewEvent.SelfAssessment({ selfAssessment: value, answeredAt }),
  })

export const replayReviewState = Effect.fn('OralStudy.OralEvidence.replayReviewState')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
) {
  const reviewHistoryRepository = yield* ReviewHistoryRepository
  const reviewScheduler = yield* ReviewScheduler
  const [content] = yield* reviewHistoryRepository.contents([oralRevisionId])

  if (
    content === undefined ||
    content.substantiveRevisionId !== content.currentSubstantiveRevisionId
  ) {
    return
  }

  const history = yield* reviewHistoryRepository.events(userId, pathId, [questionId])

  const card = OralReviewPolicy.replayReviews(
    history
      .filter(stored => stored.substantiveRevisionId === content.currentSubstantiveRevisionId)
      .map(toReviewEvent),
    (previous, rating, at) => reviewScheduler.review(questionId, previous, rating, at),
  )

  if (Option.isSome(card)) {
    yield* reviewHistoryRepository.storeStates([
      {
        userId,
        qualificationPathId: pathId,
        questionId,
        substantiveRevisionId: content.substantiveRevisionId,
        rulesVersion: OralReviewPolicy.oralReviewRulesVersion,
        card: card.value,
      },
    ])
  }
})

export const recordSelfAssessment = Effect.fn('OralStudy.OralEvidence.recordSelfAssessment')(
  function* (learner: OralLearner, evidence: AssessmentEvidence) {
    const reviewHistoryRepository = yield* ReviewHistoryRepository
    const answerStatisticsRepository = yield* AnswerStatisticsRepository
    const { userId, qualificationPathId } = learner

    yield* reviewHistoryRepository.addEvent(
      learner,
      evidence,
      OralReviewPolicy.oralReviewRulesVersion,
    )

    yield* replayReviewState(
      userId,
      qualificationPathId,
      evidence.questionId,
      evidence.oralRevisionId,
    )

    yield* answerStatisticsRepository.recordAssessment({
      oralRevisionId: evidence.oralRevisionId,
      selfAssessment: evidence.selfAssessment,
      studyDay: studyDayOf(evidence.answeredAt).start,
    })
  },
)
