import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import { DailyPlans } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PersonalQuestionRepository } from './ports/PersonalQuestionRepository.js'
import { ReviewHistoryRepository } from './ports/ReviewHistoryRepository.js'
import { StudyProgressRepository } from './ports/StudyProgressRepository.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'

export class OralStudyAccountData extends Context.Service<
  OralStudyAccountData,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/OralStudyAccountData') {
  static readonly layer = Layer.effect(
    OralStudyAccountData,
    Effect.gen(function* () {
      const personalQuestionRepository = yield* PersonalQuestionRepository
      const reviewHistoryRepository = yield* ReviewHistoryRepository
      const studySessionRepository = yield* StudySessionRepository
      const studyProgressRepository = yield* StudyProgressRepository
      const dailyPlans = yield* DailyPlans

      return OralStudyAccountData.of({
        forgetAccount: Effect.fn('OralStudy.OralStudyAccountData.forgetAccount')(userId =>
          personalQuestionRepository.deleteAccount(userId),
        ),
        resetPath: Effect.fn('OralStudy.OralStudyAccountData.resetPath')(
          function* (userId, pathId) {
            yield* reviewHistoryRepository.deletePath(userId, pathId)
            yield* studySessionRepository.deletePath(userId, pathId)
            yield* studyProgressRepository.deletePath(userId, pathId)
            yield* dailyPlans.reset({ userId, pathId, part: oralExamAccess })
          },
        ),
      })
    }),
  )
}
