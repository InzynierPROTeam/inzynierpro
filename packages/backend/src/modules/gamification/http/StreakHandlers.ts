import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as GetStreakQuery from '../application/GetStreakQuery.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Streak', handlers =>
  handlers.handle('GetStreak', () =>
    Effect.flatMap(CurrentUser, user => GetStreakQuery.execute(user.id)),
  ),
)
