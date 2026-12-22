import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import type { XpPeriod } from '~backend/modules/learning-xp/domain/LearningXpModel.js'

import type { RankedUser } from '../domain/RankingModel.js'
import type { RankingReadError } from './Errors.js'

export class RankingReader extends Context.Service<
  RankingReader,
  {
    readonly top: (period: XpPeriod) => Effect.Effect<ReadonlyArray<RankedUser>, RankingReadError>
    readonly rankedUser: (
      userId: UserId,
      period: XpPeriod,
    ) => Effect.Effect<Option.Option<RankedUser>, RankingReadError>
  }
>()('api/modules/rankings/RankingReader') {}
