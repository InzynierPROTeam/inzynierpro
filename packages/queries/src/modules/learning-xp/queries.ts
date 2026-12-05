import {
  getLearningXp,
  type GetLearningXpRequest,
  getXpHistory,
  type GetXpHistoryRequest,
} from '@inzpro/api-client/modules/learning-xp'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import {
  effectInfiniteQueryOptions,
  effectQueryOptions,
} from '~queries/lib/effect-query-options.js'

import { learningXpKeys } from './keys.js'

export const learningXpQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetLearningXpRequest = {},
) => effectQueryOptions(learningXpKeys.getLearningXp(userId, req), getLearningXp(req), httpClient)

export const xpHistoryInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetXpHistoryRequest,
) =>
  effectInfiniteQueryOptions(
    learningXpKeys.getXpHistoryInfinite(userId, req),
    cursor => getXpHistory({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )
