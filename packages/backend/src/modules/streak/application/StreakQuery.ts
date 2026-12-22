import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'
import { StreakReader } from '~backend/modules/streak/application/StreakReader.js'
import { streakOf } from '~backend/modules/streak/domain/StreakRules.js'

export const currentStreak = Effect.fn('Streak.currentStreak')(function* (userId: UserId) {
  const streakReader = yield* StreakReader
  const now = yield* DateTime.now
  const record = yield* streakReader.streak(userId)
  const todayAnswerCount = yield* streakReader.dailyAnswerCount(userId, studyDayOf(now).start)
  const bridgeCount = yield* streakReader.bridgeCount(userId)

  return streakOf(record, todayAnswerCount, now, bridgeCount)
})
