import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import { ConnectedAppNotFound } from './errors.js'
import { ConnectedAppParams } from './requests.js'
import { ConnectedAppsResponse } from './responses.js'

export const ListConnectedAppsEndpoint = HttpApiEndpoint.get('ListConnectedApps', '/', {
  query: OffsetPagination,
  success: ConnectedAppsResponse,
  error: [InvalidRequest],
}).middleware(AccountReadLimit)

export const DisconnectAppEndpoint = HttpApiEndpoint.delete('DisconnectApp', '/:clientId', {
  params: ConnectedAppParams,
  error: [InvalidRequest, ConnectedAppNotFound],
}).middleware(AccountWriteLimit)

export const ConnectedAppsApi = HttpApiGroup.make('ConnectedApps')
  .add(ListConnectedAppsEndpoint)
  .add(DisconnectAppEndpoint)
  .middleware(Authentication)
  .prefix('/identity/connected-apps')
