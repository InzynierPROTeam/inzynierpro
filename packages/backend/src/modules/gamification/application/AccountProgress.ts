import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Context, DateTime, Effect, Layer } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EarnedBadge } from '../domain/Reward.js'
import * as StreakPolicy from '../domain/StreakPolicy.js'
import { ProgressReader } from './ports/ProgressReader.js'

export class AccountProgress extends Context.Service<
  AccountProgress,
  {
    readonly find: (userId: UserId) => Effect.Effect<
      {
        readonly totalXp: LearningXp
        readonly badges: ReadonlyArray<EarnedBadge>
        readonly currentStreak: StreakLength
      },
      InfrastructureError
    >
  }
>()('backend/gamification/AccountProgress') {
  static readonly layer = Layer.effect(
    AccountProgress,
    Effect.gen(function* () {
      const progressReader = yield* ProgressReader

      return AccountProgress.of({
        find: Effect.fn('Gamification.AccountProgress.find')(function* (userId) {
          const now = yield* DateTime.now
          const { total, badges } = yield* progressReader.learningXp(userId)
          const state = yield* progressReader.streakState(userId, studyDayOf(now).start)

          return {
            totalXp: total,
            badges,
            currentStreak: StreakPolicy.streakOf(state, now).currentStreak,
          }
        }),
      })
    }),
  )
}
