import {
  getCurrentSession,
  getLoginSessions,
  type GetCurrentSessionRequest,
  type GetLoginSessionsRequest,
} from '@inzpro/api-client/modules/identity'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import {
  effectInfiniteQueryOptions,
  effectQueryOptions,
} from '~queries/lib/effect-query-options.js'

import { identityKeys } from './keys.js'

export const currentSessionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  req: GetCurrentSessionRequest = {},
) => effectQueryOptions(identityKeys.getCurrentSession(req), getCurrentSession(req), httpClient)

export const loginSessionsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetLoginSessionsRequest,
) =>
  effectInfiniteQueryOptions(
    identityKeys.getLoginSessionsInfinite(userId, req),
    cursor => getLoginSessions({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )
