import { Context, Layer, Effect, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/application/ReviewSchedulerService.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'

import {
  oralReviewRulesVersion,
  OralReviewEvidence,
  type NewOralEvidence,
} from '../domain/OralReviewStateModel.js'
import { oralReviewRating } from '../domain/ReviewStateRules.js'
import type { StudyWriteError, StudyReadError } from './Errors.js'
import { OralStudyReader } from './OralStudyReader.js'
import { OralStudyRepository } from './OralStudyRepository.js'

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
