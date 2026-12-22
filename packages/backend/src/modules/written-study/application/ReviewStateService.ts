import { Context, Layer, Effect, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/application/ReviewSchedulerService.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'

import {
  type LearningEventContext,
  type NewWrittenEvidence,
  writtenReviewRulesVersion,
} from '../domain/ReviewStateModel.js'
import { writtenReviewRating } from '../domain/ReviewStateRules.js'
import type { StudyWriteError, StudyReadError } from './Errors.js'
import { StudyReader } from './StudyReader.js'
import { StudyRepository } from './StudyRepository.js'

export class WrittenReviewService extends Context.Service<
  WrittenReviewService,
  {
    readonly recordWrittenEvidence: (
      evidence: NewWrittenEvidence,
      context: LearningEventContext,
    ) => Effect.Effect<void, StudyWriteError | StudyReadError>
  }
>()('api/modules/written-study/WrittenReviewService') {
  static readonly layer = Layer.effect(
    WrittenReviewService,
    Effect.gen(function* () {
      const studyReader = yield* StudyReader
      const studyRepository = yield* StudyRepository
      const reviewScheduler = yield* ReviewScheduler

      const recordWrittenEvidence = Effect.fn('WrittenReviewService.recordWrittenEvidence')(
        function* (evidence: NewWrittenEvidence, context: LearningEventContext) {
          const { userId, qualificationPathId: pathId, questionId } = evidence

          const answersCurrentContent = yield* studyReader.carriesCurrentContent(
            evidence.questionRevisionId,
          )

          const answeredToday = yield* studyReader.answeredContentOnStudyDay(
            userId,
            pathId,
            evidence.questionRevisionId,
            studyDayOf(context.answeredAt),
          )

          const learningEventId = yield* studyRepository.recordLearningEvent(evidence, context)

          yield* studyRepository.recordAnswerStatistic({
            questionRevisionId: evidence.questionRevisionId,
            answerId: evidence.answerId,
            isCorrect: evidence.isCorrect,
            mode: context.mode,
            assistance: context.assistance,
            studyDay: studyDayOf(context.answeredAt).start,
          })
          const card = yield* studyReader.reviewState(userId, pathId, questionId)

          const rating = writtenReviewRating({
            isCorrect: evidence.isCorrect,
            assistance: context.assistance,
            isNewCard: Option.isNone(card),
            isFirstAnswerOfStudyDay: !answeredToday,
            answersCurrentContent,
          })

          if (Option.isSome(rating)) {
            yield* studyRepository.storeReviewState({
              userId,
              qualificationPathId: pathId,
              questionId,
              questionRevisionId: evidence.questionRevisionId,
              learningEventId,
              rulesVersion: writtenReviewRulesVersion,
              card: reviewScheduler.review(questionId, card, rating.value, context.answeredAt),
            })
          }
        },
      )

      return WrittenReviewService.of({ recordWrittenEvidence })
    }),
  )
}
