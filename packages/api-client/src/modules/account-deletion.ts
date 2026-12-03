import type { DeleteAccountEndpoint } from '@inzpro/api-contracts/modules/account-deletion/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const deleteAccount = (req: DeleteAccountRequest = {}) =>
  apiAction(api => api.AccountDeletion.DeleteAccount(req))

export type DeleteAccountRequest = InferEndpointRequest<typeof DeleteAccountEndpoint>

export type DeleteAccountRes = Effect.Success<ReturnType<typeof deleteAccount>>

export type DeleteAccountError = Effect.Error<ReturnType<typeof deleteAccount>>
