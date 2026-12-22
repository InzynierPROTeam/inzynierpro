import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'

export const DeleteAccountEndpoint = HttpApiEndpoint.delete(
  'DeleteAccount',
  '/account',
  {},
).middleware(AccountWriteLimit)

export const AccountDeletionApi = HttpApiGroup.make('AccountDeletion')
  .add(DeleteAccountEndpoint)
  .middleware(Authentication)
  .prefix('/account-deletion')
