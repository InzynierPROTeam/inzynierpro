import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { CurrentSessionResponse } from '~api-contracts/modules/identity/responses.js'
import { InternalServerError, RateLimitExceeded } from '~api-contracts/utils/api-error.js'

export const GetCurrentSessionEndpoint = HttpApiEndpoint.get('GetCurrentSession', '/session', {
  success: Schema.NullOr(CurrentSessionResponse),
  error: [InternalServerError, RateLimitExceeded],
})

export const IdentityApi = HttpApiGroup.make('Identity')
  .add(GetCurrentSessionEndpoint)
  .prefix('/identity')
