import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { InternalServerError, RateLimitExceeded } from '~api-contracts/utils/api-error.js'

export const DeleteAccountEndpoint = HttpApiEndpoint.delete('DeleteAccount', '/account', {
  error: [InternalServerError, RateLimitExceeded],
})

export const AccountDeletionApi = HttpApiGroup.make('AccountDeletion')
  .add(DeleteAccountEndpoint)
  .middleware(Authentication)
  .prefix('/account-deletion')
