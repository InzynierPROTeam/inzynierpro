import type {
  ApplyChamberUpdateEndpoint,
  GetChamberUpdateProposalEndpoint,
  RejectChamberUpdateEndpoint,
} from '@inzpro/api-contracts/modules/chamber-updates/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getChamberUpdateProposal = (req: GetChamberUpdateProposalRequest) =>
  apiAction(api => api.ChamberUpdates.GetChamberUpdateProposal(req))

export type GetChamberUpdateProposalRequest = InferEndpointRequest<
  typeof GetChamberUpdateProposalEndpoint
>

export type GetChamberUpdateProposalRes = Effect.Success<
  ReturnType<typeof getChamberUpdateProposal>
>

export type GetChamberUpdateProposalError = Effect.Error<
  ReturnType<typeof getChamberUpdateProposal>
>

export const applyChamberUpdate = (req: ApplyChamberUpdateRequest) =>
  apiAction(api => api.ChamberUpdates.ApplyChamberUpdate(req))

export type ApplyChamberUpdateRequest = InferEndpointRequest<typeof ApplyChamberUpdateEndpoint>

export type ApplyChamberUpdateRes = Effect.Success<ReturnType<typeof applyChamberUpdate>>

export type ApplyChamberUpdateError = Effect.Error<ReturnType<typeof applyChamberUpdate>>

export const rejectChamberUpdate = (req: RejectChamberUpdateRequest) =>
  apiAction(api => api.ChamberUpdates.RejectChamberUpdate(req))

export type RejectChamberUpdateRequest = InferEndpointRequest<typeof RejectChamberUpdateEndpoint>

export type RejectChamberUpdateRes = Effect.Success<ReturnType<typeof rejectChamberUpdate>>

export type RejectChamberUpdateError = Effect.Error<ReturnType<typeof rejectChamberUpdate>>
