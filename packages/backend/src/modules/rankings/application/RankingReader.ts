import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import type { XpPeriod } from '~backend/modules/learning-xp/domain/LearningXpModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { RankedUser } from '../domain/RankingModel.js'

export class RankingReader extends Context.Service<
  RankingReader,
  {
    readonly top: (
      period: XpPeriod,
    ) => Effect.Effect<ReadonlyArray<RankedUser>, InfrastructureError>
    readonly rankedUser: (
      userId: UserId,
      period: XpPeriod,
    ) => Effect.Effect<Option.Option<RankedUser>, InfrastructureError>
  }
>()('api/modules/rankings/RankingReader') {}
