import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type Array as Arr, Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  BadgeXpAward,
  DailyXpAwardLimit,
  XpAward,
  XpPeriod,
  XpPeriodAmount,
  XpPeriodTotal,
} from '../../domain/XpAward.js'

export class XpLedgerRepository extends Context.Service<
  XpLedgerRepository,
  {
    readonly recordAwards: <Award extends XpAward | BadgeXpAward>(
      awards: Arr.NonEmptyReadonlyArray<Award>,
      recordedAt: DateTime.Utc,
    ) => Effect.Effect<ReadonlyArray<Award>, InfrastructureError>
    readonly recordLimitedAward: (
      award: XpAward,
      limit: { readonly studyDay: DateTime.Utc; readonly awards: DailyXpAwardLimit },
      recordedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly addPeriodXp: (
      userId: UserId,
      totals: Arr.NonEmptyReadonlyArray<XpPeriodAmount>,
      reachedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly periodTotal: (
      userId: UserId,
      period: XpPeriod,
    ) => Effect.Effect<Option.Option<XpPeriodTotal>, InfrastructureError>
    readonly deleteAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/gamification/XpLedgerRepository') {}
