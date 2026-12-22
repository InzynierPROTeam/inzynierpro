import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { currentStreak } from '~backend/modules/streak/application/StreakQuery.js'

import { failStreakRead } from './Errors.js'

export const layer = HttpApiBuilder.group(Api, 'Streak', handlers =>
  handlers.handle('GetStreak', () =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(Effect.flatMap(CurrentUser, user => currentStreak(user.id))),
      Effect.catchTags({ StreakReadError: failStreakRead }),
    ),
  ),
)
