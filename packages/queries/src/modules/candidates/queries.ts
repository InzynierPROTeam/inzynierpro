import {
  getCategoryReview,
  type GetCategoryReviewRequest,
  listCandidateBatches,
  type ListCandidateBatchesRequest,
  listCandidates,
  type ListCandidatesRequest,
  listCandidateHistory,
  getCandidate,
  type ListCandidateHistoryRequest,
  type GetCandidateRequest,
} from '@inzpro/api-client/modules/candidates'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { candidateKeys } from './keys.js'

export const listCandidateBatchesQueryOptions = (
  client: HttpClient.HttpClient,
  id: UserId,
  req: ListCandidateBatchesRequest,
) =>
  effectQueryOptions(candidateKeys.listCandidateBatches(id, req), listCandidateBatches(req), client)

export const listCandidatesQueryOptions = (
  client: HttpClient.HttpClient,
  id: UserId,
  req: ListCandidatesRequest,
) => effectQueryOptions(candidateKeys.listCandidates(id, req), listCandidates(req), client)

export const listCandidateHistoryQueryOptions = (
  client: HttpClient.HttpClient,
  id: UserId,
  req: ListCandidateHistoryRequest,
) =>
  effectQueryOptions(candidateKeys.listCandidateHistory(id, req), listCandidateHistory(req), client)

export const getCandidateQueryOptions = (
  client: HttpClient.HttpClient,
  id: UserId,
  req: GetCandidateRequest,
) => effectQueryOptions(candidateKeys.getCandidate(id, req), getCandidate(req), client)

export const getCategoryReviewQueryOptions = (
  client: HttpClient.HttpClient,
  id: UserId,
  req: GetCategoryReviewRequest,
) => effectQueryOptions(candidateKeys.getCategoryReview(id, req), getCategoryReview(req), client)
