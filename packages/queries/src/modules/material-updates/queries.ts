import {
  getChangedOralQuestions,
  type GetChangedOralQuestionsRequest,
  getChangedWrittenQuestions,
  type GetChangedWrittenQuestionsRequest,
} from '@inzpro/api-client/modules/material-updates'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectInfiniteQueryOptions } from '~queries/lib/effect-query-options.js'

import { materialUpdateKeys } from './keys.js'

export const changedWrittenQuestionsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetChangedWrittenQuestionsRequest,
) =>
  effectInfiniteQueryOptions(
    materialUpdateKeys.getChangedWrittenQuestionsInfinite(userId, req),
    cursor => getChangedWrittenQuestions({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )

export const changedOralQuestionsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetChangedOralQuestionsRequest,
) =>
  effectInfiniteQueryOptions(
    materialUpdateKeys.getChangedOralQuestionsInfinite(userId, req),
    cursor => getChangedOralQuestions({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )
