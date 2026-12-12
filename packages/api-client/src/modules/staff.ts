import type {
  AddTeamMemberEndpoint,
  ChangeTeamMemberAccessEndpoint,
  GetTeamMemberEndpoint,
  ListAccessHistoryEndpoint,
  ListTeamEndpoint,
  RemoveTeamMemberEndpoint,
} from '@inzpro/api-contracts/modules/staff/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listTeam = (req: ListTeamRequest) => apiAction(api => api.Staff.ListTeam(req))

export type ListTeamRequest = InferEndpointRequest<typeof ListTeamEndpoint>

export type ListTeamRes = Effect.Success<ReturnType<typeof listTeam>>

export type ListTeamError = Effect.Error<ReturnType<typeof listTeam>>

export const getTeamMember = (req: GetTeamMemberRequest) =>
  apiAction(api => api.Staff.GetTeamMember(req))

export type GetTeamMemberRequest = InferEndpointRequest<typeof GetTeamMemberEndpoint>

export type GetTeamMemberRes = Effect.Success<ReturnType<typeof getTeamMember>>

export type GetTeamMemberError = Effect.Error<ReturnType<typeof getTeamMember>>

export const addTeamMember = (req: AddTeamMemberRequest) =>
  apiAction(api => api.Staff.AddTeamMember(req))

export type AddTeamMemberRequest = InferEndpointRequest<typeof AddTeamMemberEndpoint>

export type AddTeamMemberRes = Effect.Success<ReturnType<typeof addTeamMember>>

export type AddTeamMemberError = Effect.Error<ReturnType<typeof addTeamMember>>

export const changeTeamMemberAccess = (req: ChangeTeamMemberAccessRequest) =>
  apiAction(api => api.Staff.ChangeTeamMemberAccess(req))

export type ChangeTeamMemberAccessRequest = InferEndpointRequest<
  typeof ChangeTeamMemberAccessEndpoint
>

export type ChangeTeamMemberAccessRes = Effect.Success<ReturnType<typeof changeTeamMemberAccess>>

export type ChangeTeamMemberAccessError = Effect.Error<ReturnType<typeof changeTeamMemberAccess>>

export const removeTeamMember = (req: RemoveTeamMemberRequest) =>
  apiAction(api => api.Staff.RemoveTeamMember(req))

export type RemoveTeamMemberRequest = InferEndpointRequest<typeof RemoveTeamMemberEndpoint>

export type RemoveTeamMemberRes = Effect.Success<ReturnType<typeof removeTeamMember>>

export type RemoveTeamMemberError = Effect.Error<ReturnType<typeof removeTeamMember>>

export const listAccessHistory = (req: ListAccessHistoryRequest) =>
  apiAction(api => api.Staff.ListAccessHistory(req))

export type ListAccessHistoryRequest = InferEndpointRequest<typeof ListAccessHistoryEndpoint>

export type ListAccessHistoryRes = Effect.Success<ReturnType<typeof listAccessHistory>>

export type ListAccessHistoryError = Effect.Error<ReturnType<typeof listAccessHistory>>
