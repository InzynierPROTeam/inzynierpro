import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { currentStreak } from '~backend/modules/streak/application/StreakQuery.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Streak', handlers =>
  handlers.handle('GetStreak', () =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(Effect.flatMap(CurrentUser, user => currentStreak(user.id))),
    ),
  ),
)
