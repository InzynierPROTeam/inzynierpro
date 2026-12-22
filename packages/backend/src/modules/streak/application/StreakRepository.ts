import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Context, type DateTime, type Effect } from 'effect'
import type {
  DailyActivity,
  StreakBridgeEvent,
  StreakRecord,
} from '~backend/modules/streak/domain/StreakModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StreakRepository extends Context.Service<
  StreakRepository,
  {
    readonly addDailyAnswers: (
      userId: UserId,
      studyDay: DateTime.Utc,
      answerCount: DailyAnswerCount,
    ) => Effect.Effect<DailyActivity, InfrastructureError>
    readonly markQualifyingDay: (
      userId: UserId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly storeStreak: (
      userId: UserId,
      record: StreakRecord,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordBridgeEvent: (
      userId: UserId,
      event: StreakBridgeEvent,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly storeBridgeCount: (
      userId: UserId,
      bridgeCount: BridgeCount,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteAccountStreak: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/streak/StreakRepository') {}
