import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EarnedBadge } from '../domain/LearningRewardModel.js'
import type { XpHistoryEntry, XpPeriod, XpPeriodTotal } from '../domain/LearningXpModel.js'

export class XpReader extends Context.Service<
  XpReader,
  {
    readonly periodTotal: (
      userId: UserId,
      period: XpPeriod,
    ) => Effect.Effect<Option.Option<XpPeriodTotal>, InfrastructureError>
    readonly earnedBadges: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<EarnedBadge>, InfrastructureError>
    readonly history: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<XpHistoryEntry>, InfrastructureError | InvalidCursor>
  }
>()('api/modules/learning-xp/XpReader') {}
