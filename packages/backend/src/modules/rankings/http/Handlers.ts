import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

import { examSessionRanking, periodRanking } from '../application/RankingQuery.js'
import { failRankingRead } from './Errors.js'
import { toRankingDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(Api, 'Rankings', handlers =>
  handlers
    .handle('GetPeriodRanking', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => periodRanking(user.id, params.period))),
        Effect.map(toRankingDto),
        Effect.catchTags({ RankingReadError: failRankingRead }),
      ),
    )
    .handle('GetExamSessionRanking', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => examSessionRanking(user.id, params.examSessionId)),
        ),
        Effect.map(toRankingDto),
        Effect.catchTags({ RankingReadError: failRankingRead }),
      ),
    ),
)
