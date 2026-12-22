import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import type { DateTime } from 'effect'
import { StreakActivityService } from '~backend/modules/streak/application/StreakActivityService.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

export const qualifyFixtureDay = (userId: UserId, at: DateTime.Utc) =>
  runFixture(
    StreakActivityService.use(streakActivityService =>
      streakActivityService.recordStreakAnswers(userId, at, DailyAnswerCount.make(5)),
    ),
  )
