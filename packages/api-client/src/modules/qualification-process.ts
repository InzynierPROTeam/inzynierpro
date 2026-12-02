import type {
  GetChecklistHistoryEndpoint,
  GetProcessGuideEndpoint,
  OpenChecklistEndpoint,
  TickChecklistItemEndpoint,
  UntickChecklistItemEndpoint,
} from '@inzpro/api-contracts/modules/qualification-process/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getProcessGuide = (req: GetProcessGuideRequest) =>
  apiAction(api => api.QualificationProcess.GetProcessGuide(req))

export type GetProcessGuideRequest = InferEndpointRequest<typeof GetProcessGuideEndpoint>

export type GetProcessGuideRes = Effect.Success<ReturnType<typeof getProcessGuide>>

export type GetProcessGuideError = Effect.Error<ReturnType<typeof getProcessGuide>>

export const openChecklist = (req: OpenChecklistRequest) =>
  apiAction(api => api.QualificationProcess.OpenChecklist(req))

export type OpenChecklistRequest = InferEndpointRequest<typeof OpenChecklistEndpoint>

export type OpenChecklistRes = Effect.Success<ReturnType<typeof openChecklist>>

export type OpenChecklistError = Effect.Error<ReturnType<typeof openChecklist>>

export const tickChecklistItem = (req: TickChecklistItemRequest) =>
  apiAction(api => api.QualificationProcess.TickChecklistItem(req))

export type TickChecklistItemRequest = InferEndpointRequest<typeof TickChecklistItemEndpoint>

export type TickChecklistItemRes = Effect.Success<ReturnType<typeof tickChecklistItem>>

export type TickChecklistItemError = Effect.Error<ReturnType<typeof tickChecklistItem>>

export const untickChecklistItem = (req: UntickChecklistItemRequest) =>
  apiAction(api => api.QualificationProcess.UntickChecklistItem(req))

export type UntickChecklistItemRequest = InferEndpointRequest<typeof UntickChecklistItemEndpoint>

export type UntickChecklistItemRes = Effect.Success<ReturnType<typeof untickChecklistItem>>

export type UntickChecklistItemError = Effect.Error<ReturnType<typeof untickChecklistItem>>

export const getChecklistHistory = (req: GetChecklistHistoryRequest) =>
  apiAction(api => api.QualificationProcess.GetChecklistHistory(req))

export type GetChecklistHistoryRequest = InferEndpointRequest<typeof GetChecklistHistoryEndpoint>

export type GetChecklistHistoryRes = Effect.Success<ReturnType<typeof getChecklistHistory>>

export type GetChecklistHistoryError = Effect.Error<ReturnType<typeof getChecklistHistory>>
