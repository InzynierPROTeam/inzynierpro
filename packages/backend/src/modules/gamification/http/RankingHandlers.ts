import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as GetRankingQuery from '../application/GetRankingQuery.js'
import { RankingScope } from '../domain/RankingPolicy.js'
import * as GamificationResponseMapper from './GamificationResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Rankings', handlers =>
  handlers
    .handle('GetPeriodRanking', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        GetRankingQuery.execute({ userId: user.id, scope: RankingScope.Period(params) }),
      ).pipe(Effect.map(GamificationResponseMapper.toRankingResponse)),
    )
    .handle('GetExamSessionRanking', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        GetRankingQuery.execute({ userId: user.id, scope: RankingScope.ExamSession(params) }),
      ).pipe(Effect.map(GamificationResponseMapper.toRankingResponse)),
    ),
)
