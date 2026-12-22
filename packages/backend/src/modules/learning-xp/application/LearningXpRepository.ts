import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type Array as Arr, Context, type DateTime, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  BadgeXpAward,
  DailyXpAwardLimit,
  XpAward,
  XpPeriodAmount,
} from '../domain/LearningXpModel.js'
import type { xpStudyDate } from '../domain/LearningXpRules.js'

export class XpRepository extends Context.Service<
  XpRepository,
  {
    readonly recordAward: (
      award: XpAward,
      studyDate: ReturnType<typeof xpStudyDate>,
      dailyLimit?: DailyXpAwardLimit,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly recordAwards: (
      awards: Arr.NonEmptyReadonlyArray<XpAward>,
    ) => Effect.Effect<ReadonlyArray<XpAward>, InfrastructureError>
    readonly recordBadge: (award: BadgeXpAward) => Effect.Effect<boolean, InfrastructureError>
    readonly addPeriodXp: (
      userId: UserId,
      totals: Arr.NonEmptyReadonlyArray<XpPeriodAmount>,
      reachedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteAccountXp: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-xp/XpRepository') {}
