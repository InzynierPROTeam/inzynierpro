import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { currentStreak } from '~api/modules/streak/application/streak.query.js'

import { failStreakRead } from './errors.js'

export const layer = HttpApiBuilder.group(Api, 'Streak', handlers =>
  handlers.handle('GetStreak', () =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(Effect.flatMap(CurrentUser, user => currentStreak(user.id))),
      Effect.catchTags({ StreakReadError: failStreakRead }),
    ),
  ),
)
