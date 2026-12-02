import {
  getExamFeedback,
  type GetExamFeedbackRequest,
  getMySubmissions,
  type GetMySubmissionsRequest,
} from '@inzpro/api-client/modules/submissions'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import {
  effectInfiniteQueryOptions,
  effectQueryOptions,
} from '~queries/lib/effect-query-options.js'

import { submissionKeys } from './keys.js'

export const mySubmissionsInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetMySubmissionsRequest,
) =>
  effectInfiniteQueryOptions(
    submissionKeys.getMySubmissionsInfinite(userId, req),
    cursor => getMySubmissions({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )

export const examFeedbackQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetExamFeedbackRequest,
) =>
  effectQueryOptions(submissionKeys.getExamFeedback(userId, req), getExamFeedback(req), httpClient)
