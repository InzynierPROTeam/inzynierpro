import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  BadgeXpAward,
  DailyXpAwardLimit,
  XpAward,
  XpPeriod,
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
    readonly recordBadge: (award: BadgeXpAward) => Effect.Effect<boolean, InfrastructureError>
    readonly addPeriodXp: (
      award: XpAward,
      period: XpPeriod,
      reachedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteAccountXp: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-xp/XpRepository') {}
