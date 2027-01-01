import type {
  DecideImageRequestEndpoint,
  GetEditorialQueuesEndpoint,
  ListImageRequestsEndpoint,
  ClearCompatibilityFlagEndpoint,
  GetContentProposalEndpoint,
} from '@inzpro/api-contracts/modules/content-proposals/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getContentProposal = (req: GetContentProposalRequest) =>
  apiAction(api => api.ContentProposals.GetContentProposal(req))

export type GetContentProposalRequest = InferEndpointRequest<typeof GetContentProposalEndpoint>

export type GetContentProposalRes = Effect.Success<ReturnType<typeof getContentProposal>>

export type GetContentProposalError = Effect.Error<ReturnType<typeof getContentProposal>>

export const clearCompatibilityFlag = (req: ClearCompatibilityFlagRequest) =>
  apiAction(api => api.ContentProposals.ClearCompatibilityFlag(req))

export type ClearCompatibilityFlagRequest = InferEndpointRequest<
  typeof ClearCompatibilityFlagEndpoint
>

export type ClearCompatibilityFlagRes = Effect.Success<ReturnType<typeof clearCompatibilityFlag>>

export type ClearCompatibilityFlagError = Effect.Error<ReturnType<typeof clearCompatibilityFlag>>

export const getEditorialQueues = (req: GetEditorialQueuesRequest) =>
  apiAction(api => api.ContentProposals.GetEditorialQueues(req))

export type GetEditorialQueuesRequest = InferEndpointRequest<typeof GetEditorialQueuesEndpoint>

export type GetEditorialQueuesRes = Effect.Success<ReturnType<typeof getEditorialQueues>>

export type GetEditorialQueuesError = Effect.Error<ReturnType<typeof getEditorialQueues>>

export const listImageRequests = (req: ListImageRequestsRequest) =>
  apiAction(api => api.ContentProposals.ListImageRequests(req))

export type ListImageRequestsRequest = InferEndpointRequest<typeof ListImageRequestsEndpoint>

export type ListImageRequestsRes = Effect.Success<ReturnType<typeof listImageRequests>>

export type ListImageRequestsError = Effect.Error<ReturnType<typeof listImageRequests>>

export const decideImageRequest = (req: DecideImageRequestRequest) =>
  apiAction(api => api.ContentProposals.DecideImageRequest(req))

export type DecideImageRequestRequest = InferEndpointRequest<typeof DecideImageRequestEndpoint>

export type DecideImageRequestRes = Effect.Success<ReturnType<typeof decideImageRequest>>

export type DecideImageRequestError = Effect.Error<ReturnType<typeof decideImageRequest>>
