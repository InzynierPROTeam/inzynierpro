import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { LearningRewardsService, noLearningRewards } from '~backend/modules/learning-xp/public.js'
import { StudySessionMissing } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import * as WrittenRewardPolicy from '../domain/WrittenRewardPolicy.js'
import * as WrittenStudySessionDecider from '../domain/WrittenStudySessionDecider.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: StudySessionId
}

export const execute = Effect.fn('EndStudySessionCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const studySessionRepository = yield* StudySessionRepository
  const learningRewardsService = yield* LearningRewardsService
  const preparationAccessService = yield* PreparationAccessService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* preparationAccessService.require(userId, pathId, {
        part: writtenExamAccess,
      })

      const found = yield* studySessionRepository.find({ userId, pathId, sessionId }, Option.none())

      if (Option.isNone(found)) {
        return yield* new StudySessionMissing()
      }

      const at = yield* DateTime.now

      const events = yield* WrittenStudySessionDecider.decide(
        found.value,
        WrittenStudySessionDecider.SessionCommand.End({ at }),
      )

      if (events.length === 0) {
        return noLearningRewards
      }

      yield* studySessionRepository.save(sessionId, events)

      const { achievements, badges } = WrittenRewardPolicy.endedSessionRewards(
        events.reduce(WrittenStudySessionDecider.evolve, found.value),
      )

      return yield* learningRewardsService.grantLearningRewards(
        { userId, pathId, examSessionId: goal.examSessionId, at },
        achievements,
        badges,
      )
    }),
  )
})
