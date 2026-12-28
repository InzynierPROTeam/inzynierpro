import type {
  GetGuidelinesVersionEndpoint,
  ListGuidelinesVersionsEndpoint,
  SaveEditorialGuidelinesEndpoint,
  GetCurrentGuidelinesEndpoint,
} from '@inzpro/api-contracts/modules/editorial-guidelines/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listGuidelinesVersions = (req: ListGuidelinesVersionsRequest) =>
  apiAction(api => api.EditorialGuidelines.ListGuidelinesVersions(req))

export type ListGuidelinesVersionsRequest = InferEndpointRequest<
  typeof ListGuidelinesVersionsEndpoint
>

export type ListGuidelinesVersionsRes = Effect.Success<ReturnType<typeof listGuidelinesVersions>>

export type ListGuidelinesVersionsError = Effect.Error<ReturnType<typeof listGuidelinesVersions>>

export const getCurrentGuidelines = (req: GetCurrentGuidelinesRequest = {}) =>
  apiAction(api => api.EditorialGuidelines.GetCurrentGuidelines(req))

export type GetCurrentGuidelinesRequest = InferEndpointRequest<typeof GetCurrentGuidelinesEndpoint>

export type GetCurrentGuidelinesRes = Effect.Success<ReturnType<typeof getCurrentGuidelines>>

export type GetCurrentGuidelinesError = Effect.Error<ReturnType<typeof getCurrentGuidelines>>

export const getGuidelinesVersion = (req: GetGuidelinesVersionRequest) =>
  apiAction(api => api.EditorialGuidelines.GetGuidelinesVersion(req))

export type GetGuidelinesVersionRequest = InferEndpointRequest<typeof GetGuidelinesVersionEndpoint>

export type GetGuidelinesVersionRes = Effect.Success<ReturnType<typeof getGuidelinesVersion>>

export type GetGuidelinesVersionError = Effect.Error<ReturnType<typeof getGuidelinesVersion>>

export const saveEditorialGuidelines = (req: SaveEditorialGuidelinesRequest) =>
  apiAction(api => api.EditorialGuidelines.SaveEditorialGuidelines(req))

export type SaveEditorialGuidelinesRequest = InferEndpointRequest<
  typeof SaveEditorialGuidelinesEndpoint
>

export type SaveEditorialGuidelinesRes = Effect.Success<ReturnType<typeof saveEditorialGuidelines>>

export type SaveEditorialGuidelinesError = Effect.Error<ReturnType<typeof saveEditorialGuidelines>>
