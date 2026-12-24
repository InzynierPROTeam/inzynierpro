import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  LearningAchievement,
  LearningRewards,
  noRewards,
} from '~backend/modules/gamification/public.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { StudySessionNotFound } from '~backend/modules/learning/public.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const endOralSession = Effect.fn('Study.endOralSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: OralStudySessionId,
) {
  const oralStudyReader = yield* OralStudyReader
  const oralStudyRepository = yield* OralStudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const learningRewards = yield* LearningRewards

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
      const session = yield* oralStudyReader.session(userId, pathId, sessionId)

      if (Option.isNone(session)) {
        return yield* new StudySessionNotFound()
      }

      if (Option.isSome(session.value.endedAt)) {
        return { session: session.value, rewards: noRewards }
      }

      const ended = yield* oralStudyRepository.endSession(sessionId)

      const { rewards } = yield* learningRewards.record({
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        occurredAt: yield* DateTime.now,
        answers: [],
        completedRounds: [],
        finishedExam: Option.none(),
        achievements:
          ended.answeredCount > 0
            ? [LearningAchievement.FinishedSession({ part: oralExamAccess, kind: ended.kind })]
            : [],
      })

      return { session: ended, rewards }
    }),
  )
})
