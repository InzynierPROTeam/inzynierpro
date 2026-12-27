import type {
  GetPathCatalogueEndpoint,
  EditSpecializationEndpoint,
  EditQualificationKindEndpoint,
  EditQualificationScopeEndpoint,
  CreateSpecializationEndpoint,
  CreateQualificationKindEndpoint,
  CreateQualificationScopeEndpoint,
  CreatePathEndpoint,
  SetPathPublicationEndpoint,
} from '@inzpro/api-contracts/modules/path-catalogue/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getPathCatalogue = (req: GetPathCatalogueRequest = {}) =>
  apiAction(api => api.AdminPathCatalogue.GetPathCatalogue(req))

export type GetPathCatalogueRequest = InferEndpointRequest<typeof GetPathCatalogueEndpoint>

export type GetPathCatalogueRes = Effect.Success<ReturnType<typeof getPathCatalogue>>

export type GetPathCatalogueError = Effect.Error<ReturnType<typeof getPathCatalogue>>

export const editSpecialization = (req: EditSpecializationRequest) =>
  apiAction(api => api.AdminPathCatalogue.EditSpecialization(req))

export type EditSpecializationRequest = InferEndpointRequest<typeof EditSpecializationEndpoint>

export type EditSpecializationRes = Effect.Success<ReturnType<typeof editSpecialization>>

export type EditSpecializationError = Effect.Error<ReturnType<typeof editSpecialization>>

export const editQualificationKind = (req: EditQualificationKindRequest) =>
  apiAction(api => api.AdminPathCatalogue.EditQualificationKind(req))

export type EditQualificationKindRequest = InferEndpointRequest<
  typeof EditQualificationKindEndpoint
>

export type EditQualificationKindRes = Effect.Success<ReturnType<typeof editQualificationKind>>

export type EditQualificationKindError = Effect.Error<ReturnType<typeof editQualificationKind>>

export const editQualificationScope = (req: EditQualificationScopeRequest) =>
  apiAction(api => api.AdminPathCatalogue.EditQualificationScope(req))

export type EditQualificationScopeRequest = InferEndpointRequest<
  typeof EditQualificationScopeEndpoint
>

export type EditQualificationScopeRes = Effect.Success<ReturnType<typeof editQualificationScope>>

export type EditQualificationScopeError = Effect.Error<ReturnType<typeof editQualificationScope>>

export const createSpecialization = (req: CreateSpecializationRequest) =>
  apiAction(api => api.AdminPathCatalogue.CreateSpecialization(req))

export type CreateSpecializationRequest = InferEndpointRequest<typeof CreateSpecializationEndpoint>

export type CreateSpecializationRes = Effect.Success<ReturnType<typeof createSpecialization>>

export type CreateSpecializationError = Effect.Error<ReturnType<typeof createSpecialization>>

export const createQualificationKind = (req: CreateQualificationKindRequest) =>
  apiAction(api => api.AdminPathCatalogue.CreateQualificationKind(req))

export type CreateQualificationKindRequest = InferEndpointRequest<
  typeof CreateQualificationKindEndpoint
>

export type CreateQualificationKindRes = Effect.Success<ReturnType<typeof createQualificationKind>>

export type CreateQualificationKindError = Effect.Error<ReturnType<typeof createQualificationKind>>

export const createQualificationScope = (req: CreateQualificationScopeRequest) =>
  apiAction(api => api.AdminPathCatalogue.CreateQualificationScope(req))

export type CreateQualificationScopeRequest = InferEndpointRequest<
  typeof CreateQualificationScopeEndpoint
>

export type CreateQualificationScopeRes = Effect.Success<
  ReturnType<typeof createQualificationScope>
>

export type CreateQualificationScopeError = Effect.Error<
  ReturnType<typeof createQualificationScope>
>

export const createPath = (req: CreatePathRequest) =>
  apiAction(api => api.AdminPathCatalogue.CreatePath(req))

export type CreatePathRequest = InferEndpointRequest<typeof CreatePathEndpoint>

export type CreatePathRes = Effect.Success<ReturnType<typeof createPath>>

export type CreatePathError = Effect.Error<ReturnType<typeof createPath>>

export const setPathPublication = (req: SetPathPublicationRequest) =>
  apiAction(api => api.AdminPathCatalogue.SetPathPublication(req))

export type SetPathPublicationRequest = InferEndpointRequest<typeof SetPathPublicationEndpoint>

export type SetPathPublicationRes = Effect.Success<ReturnType<typeof setPathPublication>>

export type SetPathPublicationError = Effect.Error<ReturnType<typeof setPathPublication>>
