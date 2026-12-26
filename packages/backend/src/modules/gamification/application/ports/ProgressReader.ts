import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Context, type DateTime, type Effect } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EarnedBadge } from '../../domain/Reward.js'
import type { StreakState } from '../../domain/Streak.js'
import type { XpHistoryEntry } from '../../domain/XpAward.js'

export type LearningXpProgress = {
  readonly total: LearningXp
  readonly badges: ReadonlyArray<EarnedBadge>
}

export class ProgressReader extends Context.Service<
  ProgressReader,
  {
    readonly learningXp: (userId: UserId) => Effect.Effect<LearningXpProgress, InfrastructureError>
    readonly streakState: (
      userId: UserId,
      today: DateTime.Utc,
    ) => Effect.Effect<StreakState, InfrastructureError>
    readonly xpHistory: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<XpHistoryEntry>, InfrastructureError | InvalidCursor>
  }
>()('backend/gamification/ProgressReader') {}
