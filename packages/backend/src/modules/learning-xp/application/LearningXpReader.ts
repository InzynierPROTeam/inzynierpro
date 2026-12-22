import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'

import type { EarnedBadge } from '../domain/LearningRewardModel.js'
import type { XpHistoryEntry, XpPeriod, XpPeriodTotal } from '../domain/LearningXpModel.js'
import type { XpReadError } from './Errors.js'

export class XpReader extends Context.Service<
  XpReader,
  {
    readonly periodTotal: (
      userId: UserId,
      period: XpPeriod,
    ) => Effect.Effect<Option.Option<XpPeriodTotal>, XpReadError>
    readonly earnedBadges: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<EarnedBadge>, XpReadError>
    readonly history: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<XpHistoryEntry>, XpReadError | InvalidCursor>
  }
>()('api/modules/learning-xp/XpReader') {}
