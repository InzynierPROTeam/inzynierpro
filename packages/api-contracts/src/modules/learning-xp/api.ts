import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { InvalidRequest, RateLimitExceeded } from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import { LearningXpResponse, XpHistoryResponse } from './responses.js'

export const GetLearningXpEndpoint = HttpApiEndpoint.get('GetLearningXp', '/learning-xp', {
  success: LearningXpResponse,
  error: RateLimitExceeded,
})

export const GetXpHistoryEndpoint = HttpApiEndpoint.get('GetXpHistory', '/learning-xp/history', {
  query: CursorPagination,
  success: XpHistoryResponse,
  error: [RateLimitExceeded, InvalidRequest],
})

export const LearningXpApi = HttpApiGroup.make('LearningXp')
  .add(GetLearningXpEndpoint)
  .add(GetXpHistoryEndpoint)
  .middleware(Authentication)
