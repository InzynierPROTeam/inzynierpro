import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  CurrentSessionResponse,
  LoginSessionsResponse,
} from '~api-contracts/modules/identity/responses.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const GetCurrentSessionEndpoint = HttpApiEndpoint.get('GetCurrentSession', '/session', {
  success: Schema.NullOr(CurrentSessionResponse),
  error: [InternalServerError, RateLimitExceeded],
})

export const GetLoginSessionsEndpoint = HttpApiEndpoint.get('GetLoginSessions', '/sessions', {
  query: CursorPagination,
  success: LoginSessionsResponse,
  error: [InternalServerError, InvalidRequest, RateLimitExceeded],
}).middleware(Authentication)

export const IdentityApi = HttpApiGroup.make('Identity')
  .add(GetCurrentSessionEndpoint)
  .add(GetLoginSessionsEndpoint)
  .prefix('/identity')
