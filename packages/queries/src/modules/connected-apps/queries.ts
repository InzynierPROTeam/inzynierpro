import {
  listConnectedApps,
  type ListConnectedAppsRequest,
} from '@inzpro/api-client/modules/connected-apps'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { connectedAppKeys } from './keys.js'

export const connectedAppsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListConnectedAppsRequest,
) => effectQueryOptions(connectedAppKeys.list(userId, req), listConnectedApps(req), httpClient)
