import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit } from '~api-contracts/middleware/rate-limit/api.js'

import { Streak } from './responses.js'

export const GetStreakEndpoint = HttpApiEndpoint.get('GetStreak', '/streak', {
  success: Streak,
}).middleware(AccountReadLimit)

export const StreakApi = HttpApiGroup.make('Streak')
  .add(GetStreakEndpoint)
  .middleware(Authentication)
