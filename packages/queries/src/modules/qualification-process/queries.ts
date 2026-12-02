import {
  getChecklistHistory,
  type GetChecklistHistoryRequest,
  getProcessGuide,
  type GetProcessGuideRequest,
  openChecklist,
  type OpenChecklistRequest,
} from '@inzpro/api-client/modules/qualification-process'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import {
  effectInfiniteQueryOptions,
  effectQueryOptions,
} from '~queries/lib/effect-query-options.js'

import { qualificationProcessKeys } from './keys.js'

export const processGuideQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetProcessGuideRequest,
) =>
  effectQueryOptions(
    qualificationProcessKeys.getProcessGuide(userId, req),
    getProcessGuide(req),
    httpClient,
  )

export const checklistQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: OpenChecklistRequest,
) =>
  effectQueryOptions(
    qualificationProcessKeys.openChecklist(userId, req),
    openChecklist(req),
    httpClient,
  )

export const checklistHistoryInfiniteQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetChecklistHistoryRequest,
) =>
  effectInfiniteQueryOptions(
    qualificationProcessKeys.getChecklistHistory(userId, req),
    cursor => getChecklistHistory({ ...req, query: { ...req.query, cursor } }),
    httpClient,
    req.query.cursor,
  )
