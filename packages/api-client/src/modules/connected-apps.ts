import type {
  DisconnectAppEndpoint,
  ListConnectedAppsEndpoint,
} from '@inzpro/api-contracts/modules/connected-apps/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listConnectedApps = (req: ListConnectedAppsRequest) =>
  apiAction(api => api.ConnectedApps.ListConnectedApps(req))

export type ListConnectedAppsRequest = InferEndpointRequest<typeof ListConnectedAppsEndpoint>

export type ListConnectedAppsRes = Effect.Success<ReturnType<typeof listConnectedApps>>

export type ListConnectedAppsError = Effect.Error<ReturnType<typeof listConnectedApps>>

export const disconnectApp = (req: DisconnectAppRequest) =>
  apiAction(api => api.ConnectedApps.DisconnectApp(req))

export type DisconnectAppRequest = InferEndpointRequest<typeof DisconnectAppEndpoint>

export type DisconnectAppRes = Effect.Success<ReturnType<typeof disconnectApp>>

export type DisconnectAppError = Effect.Error<ReturnType<typeof disconnectApp>>
