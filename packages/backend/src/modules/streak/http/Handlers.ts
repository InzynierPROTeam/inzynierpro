import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { currentStreak } from '~backend/modules/streak/application/StreakQuery.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Streak', handlers =>
  handlers.handle('GetStreak', () => Effect.flatMap(CurrentUser, user => currentStreak(user.id))),
)
