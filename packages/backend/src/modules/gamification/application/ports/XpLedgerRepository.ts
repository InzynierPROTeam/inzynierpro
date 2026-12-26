import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type Array as Arr, Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  BadgeXpAward,
  DailyXpAwardLimit,
  RecordedXp,
  XpAward,
  XpPeriod,
  XpPeriodAmount,
  XpPeriodStanding,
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
    readonly userIds: Effect.Effect<ReadonlyArray<UserId>, InfrastructureError>
    readonly lockPeriodTotals: Effect.Effect<void, InfrastructureError>
    readonly ledger: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<RecordedXp>, InfrastructureError>
    readonly periodStandings: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<XpPeriodStanding>, InfrastructureError>
    readonly replacePeriodStandings: (
      userId: UserId,
      standings: ReadonlyArray<XpPeriodStanding>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/gamification/XpLedgerRepository') {}
