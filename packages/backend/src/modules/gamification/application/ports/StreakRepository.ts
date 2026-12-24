import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DailyActivity, StreakBridgeEvent, StreakRecord } from '../../domain/Streak.js'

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
      qualifiedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly findStreak: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<StreakRecord>, InfrastructureError>
    readonly qualifyingDays: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<DateTime.Utc>, InfrastructureError>
    readonly bridgedDays: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<DateTime.Utc>, InfrastructureError>
    readonly bridgeCount: (userId: UserId) => Effect.Effect<BridgeCount, InfrastructureError>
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
    readonly deleteAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/gamification/StreakRepository') {}
