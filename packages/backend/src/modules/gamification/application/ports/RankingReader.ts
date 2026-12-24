import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { Standings } from '../../domain/Ranking.js'
import type { XpPeriod } from '../../domain/XpAward.js'

export class RankingReader extends Context.Service<
  RankingReader,
  {
    readonly standings: (
      period: XpPeriod,
      viewerId: UserId,
    ) => Effect.Effect<Standings, InfrastructureError>
  }
>()('backend/gamification/RankingReader') {}
