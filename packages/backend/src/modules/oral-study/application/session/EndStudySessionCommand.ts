import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { StudySessionNotFound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as OralRewardPolicy from '../../domain/session/OralRewardPolicy.js'
import * as OralStudySessionDecider from '../../domain/session/OralStudySessionDecider.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
}

export const execute = Effect.fn('OralStudy.EndStudySessionCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const studySessionRepository = yield* StudySessionRepository
  const studySessionReader = yield* StudySessionReader
  const learningRewards = yield* LearningRewards
  const preparationAccess = yield* PreparationAccess

  const key = { userId, pathId, sessionId }

  const end = Effect.gen(function* () {
    yield* userLocks.lockUser(userId)

    const { goal } = yield* preparationAccess.require(userId, pathId, {
      part: oralExamAccess,
    })

    const found = yield* studySessionRepository.find(key)

    if (Option.isNone(found)) {
      return yield* new StudySessionNotFound()
    }

    const at = yield* DateTime.now

    const events = yield* OralStudySessionDecider.decide(
      found.value,
      OralStudySessionDecider.SessionCommand.End({ at }),
    )

    if (events.length === 0) {
      return noRewards
    }

    yield* studySessionRepository.save(sessionId, events)

    const { rewards } = yield* learningRewards.record({
      userId,
      pathId,
      examSessionId: goal.examSessionId,
      occurredAt: at,
      answers: [],
      completedRounds: [],
      finishedExam: Option.none(),
      achievements: OralRewardPolicy.endedSessionAchievements(
        events.reduce(OralStudySessionDecider.evolve, found.value),
      ),
    })

    return rewards
  })

  return yield* transaction.run(
    Effect.gen(function* () {
      const rewards = yield* end
      const session = yield* Effect.fromOption(yield* studySessionReader.find(key))

      return { rewards, session }
    }),
  )
}, InfrastructureError.wrap('EndStudySessionCommand'))
