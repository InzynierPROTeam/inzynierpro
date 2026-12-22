import { Context, Layer, Effect, Option } from 'effect'
import { ReviewScheduler } from '~api/modules/learning/application/review-scheduler.service.js'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'

import {
  oralReviewRulesVersion,
  OralReviewEvidence,
  type NewOralEvidence,
} from '../domain/oral-review-state.model.js'
import { oralReviewRating } from '../domain/review-state.rules.js'
import type { StudyWriteError, StudyReadError } from './errors.js'
import { OralStudyReader } from './oral-study.reader.js'
import { OralStudyRepository } from './oral-study.repository.js'

export class OralReviewService extends Context.Service<
  OralReviewService,
  {
    readonly recordOralEvidence: (
      evidence: NewOralEvidence,
    ) => Effect.Effect<void, StudyWriteError | StudyReadError>
  }
>()('api/modules/oral-study/OralReviewService') {
  static readonly layer = Layer.effect(
    OralReviewService,
    Effect.gen(function* () {
      const oralStudyReader = yield* OralStudyReader
      const oralStudyRepository = yield* OralStudyRepository
      const reviewScheduler = yield* ReviewScheduler

      const recordOralEvidence = Effect.fn('OralReviewService.recordOralEvidence')(function* (
        evidence: NewOralEvidence,
      ) {
        const { userId, qualificationPathId, questionId, oralRevisionId, answeredAt } = evidence
        const answersCurrentContent = yield* oralStudyReader.carriesCurrentContent(oralRevisionId)
        const studyDay = studyDayOf(answeredAt)

        const answeredToday = yield* oralStudyReader.answeredContentOnStudyDay(
          userId,
          qualificationPathId,
          oralRevisionId,
          studyDay,
        )

        const learningEventId = yield* oralStudyRepository.recordLearningEvent(evidence)

        yield* oralStudyRepository.recordSelfAssessmentStatistic({
          oralRevisionId,
          selfAssessment: evidence.selfAssessment,
          studyDay: studyDay.start,
        })

        const card = yield* oralStudyReader.reviewState(userId, qualificationPathId, questionId)

        const rating = oralReviewRating({
          selfAssessment: evidence.selfAssessment,
          isFirstAnswerOfStudyDay: !answeredToday,
          answersCurrentContent,
        })

        if (Option.isSome(rating)) {
          yield* oralStudyRepository.storeReviewState({
            userId,
            qualificationPathId,
            questionId,
            oralRevisionId,
            evidence: OralReviewEvidence.SelfAssessment({ learningEventId }),
            rulesVersion: oralReviewRulesVersion,
            card: reviewScheduler.review(questionId, card, rating.value, answeredAt),
          })
        }
      })

      return OralReviewService.of({ recordOralEvidence })
    }),
  )
}
