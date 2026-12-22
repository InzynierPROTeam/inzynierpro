import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BridgeCount, DailyAnswerCount } from '@inzpro/domain/modules/streak/streak'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { StreakRecord } from '~backend/modules/streak/domain/StreakModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StreakReader extends Context.Service<
  StreakReader,
  {
    readonly streak: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<StreakRecord>, InfrastructureError>
    readonly dailyAnswerCount: (
      userId: UserId,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<DailyAnswerCount, InfrastructureError>
    readonly qualifyingDays: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<DateTime.Utc>, InfrastructureError>
    readonly bridgedDays: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<DateTime.Utc>, InfrastructureError>
    readonly bridgeCount: (userId: UserId) => Effect.Effect<BridgeCount, InfrastructureError>
  }
>()('api/modules/streak/StreakReader') {}
