import type { UserId } from '@inzpro/domain/modules/identity/user'
import { perfectWrittenSessionBadge } from '@inzpro/domain/modules/learning-xp/badge'
import {
  regularStudySession,
  type StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import {
  LearningAchievement,
  noLearningRewards,
} from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import { StudySessionMissing } from '~backend/modules/learning/domain/Errors.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'

const perfectSessionMinimumQuestions = 10

export const endSession = Effect.fn('Study.endSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: StudySessionId,
) {
  const studyReader = yield* StudyReader
  const studyRepository = yield* StudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewardsService = yield* LearningRewardsService

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
      const session = yield* studyReader.session(userId, pathId, sessionId)

      if (Option.isNone(session)) {
        return yield* new StudySessionMissing()
      }

      if (Option.isSome(session.value.endedAt)) {
        return { session: session.value, rewards: noLearningRewards }
      }

      const ended = yield* studyRepository.endSession(sessionId)

      const canBePerfect =
        ended.kind === regularStudySession &&
        ended.questionCount >= perfectSessionMinimumQuestions &&
        ended.answeredCount === ended.questionCount &&
        ended.skippedCount === 0

      const counts = canBePerfect ? yield* studyReader.sessionResultCounts(ended.id) : null

      const rewards = yield* learningRewardsService.grantLearningRewards(
        { userId, pathId, examSessionId: goal.examSessionId, at: yield* DateTime.now },
        ended.answeredCount > 0
          ? [LearningAchievement.FinishedSession({ part: writtenExamAccess, kind: ended.kind })]
          : [],
        counts !== null && counts.correct === ended.questionCount && counts.assisted === 0
          ? [perfectWrittenSessionBadge]
          : [],
      )

      return { session: ended, rewards }
    }),
  )
})
