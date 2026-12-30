import type {
  GetCategoryReviewEndpoint,
  ApproveCategoryReviewEndpoint,
  ListCandidateBatchesEndpoint,
  ListCandidatesEndpoint,
  ListCandidateHistoryEndpoint,
  GetCandidateEndpoint,
  AddCandidateEndpoint,
  DecideCandidateEndpoint,
} from '@inzpro/api-contracts/modules/candidates/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listCandidateBatches = (req: ListCandidateBatchesRequest) =>
  apiAction(api => api.Candidates.ListCandidateBatches(req))

export type ListCandidateBatchesRequest = InferEndpointRequest<typeof ListCandidateBatchesEndpoint>

export type ListCandidateBatchesRes = Effect.Success<ReturnType<typeof listCandidateBatches>>

export type ListCandidateBatchesError = Effect.Error<ReturnType<typeof listCandidateBatches>>

export const listCandidates = (req: ListCandidatesRequest) =>
  apiAction(api => api.Candidates.ListCandidates(req))

export type ListCandidatesRequest = InferEndpointRequest<typeof ListCandidatesEndpoint>

export type ListCandidatesRes = Effect.Success<ReturnType<typeof listCandidates>>

export type ListCandidatesError = Effect.Error<ReturnType<typeof listCandidates>>

export const listCandidateHistory = (req: ListCandidateHistoryRequest) =>
  apiAction(api => api.Candidates.ListCandidateHistory(req))

export type ListCandidateHistoryRequest = InferEndpointRequest<typeof ListCandidateHistoryEndpoint>

export type ListCandidateHistoryRes = Effect.Success<ReturnType<typeof listCandidateHistory>>

export type ListCandidateHistoryError = Effect.Error<ReturnType<typeof listCandidateHistory>>

export const getCandidate = (req: GetCandidateRequest) =>
  apiAction(api => api.Candidates.GetCandidate(req))

export type GetCandidateRequest = InferEndpointRequest<typeof GetCandidateEndpoint>

export type GetCandidateRes = Effect.Success<ReturnType<typeof getCandidate>>

export type GetCandidateError = Effect.Error<ReturnType<typeof getCandidate>>

export const addCandidate = (req: AddCandidateRequest) =>
  apiAction(api => api.Candidates.AddCandidate(req))

export type AddCandidateRequest = InferEndpointRequest<typeof AddCandidateEndpoint>

export type AddCandidateRes = Effect.Success<ReturnType<typeof addCandidate>>

export type AddCandidateError = Effect.Error<ReturnType<typeof addCandidate>>

export const decideCandidate = (req: DecideCandidateRequest) =>
  apiAction(api => api.Candidates.DecideCandidate(req))

export type DecideCandidateRequest = InferEndpointRequest<typeof DecideCandidateEndpoint>

export type DecideCandidateRes = Effect.Success<ReturnType<typeof decideCandidate>>

export type DecideCandidateError = Effect.Error<ReturnType<typeof decideCandidate>>

export const getCategoryReview = (req: GetCategoryReviewRequest) =>
  apiAction(api => api.Candidates.GetCategoryReview(req))

export type GetCategoryReviewRequest = InferEndpointRequest<typeof GetCategoryReviewEndpoint>

export type GetCategoryReviewRes = Effect.Success<ReturnType<typeof getCategoryReview>>

export type GetCategoryReviewError = Effect.Error<ReturnType<typeof getCategoryReview>>

export const approveCategoryReview = (req: ApproveCategoryReviewRequest) =>
  apiAction(api => api.Candidates.ApproveCategoryReview(req))

export type ApproveCategoryReviewRequest = InferEndpointRequest<
  typeof ApproveCategoryReviewEndpoint
>

export type ApproveCategoryReviewRes = Effect.Success<ReturnType<typeof approveCategoryReview>>

export type ApproveCategoryReviewError = Effect.Error<ReturnType<typeof approveCategoryReview>>
