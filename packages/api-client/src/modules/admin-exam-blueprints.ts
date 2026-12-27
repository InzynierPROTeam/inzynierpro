import type {
  GetManagedExamBlueprintsEndpoint,
  GetExamBlueprintOptionsEndpoint,
  GetManagedExamBlueprintEndpoint,
  GetExamBlueprintPathPreviewEndpoint,
  PublishExamBlueprintEndpoint,
  PublishExamBlueprintVersionEndpoint,
  AssignExamBlueprintEndpoint,
} from '@inzpro/api-contracts/modules/exam-blueprints/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getManagedExamBlueprints = (req: GetManagedExamBlueprintsRequest) =>
  apiAction(api => api.AdminExamBlueprints.GetManagedExamBlueprints(req))

export type GetManagedExamBlueprintsRequest = InferEndpointRequest<
  typeof GetManagedExamBlueprintsEndpoint
>

export type GetManagedExamBlueprintsRes = Effect.Success<
  ReturnType<typeof getManagedExamBlueprints>
>

export type GetManagedExamBlueprintsError = Effect.Error<
  ReturnType<typeof getManagedExamBlueprints>
>

export const getExamBlueprintOptions = (req: GetExamBlueprintOptionsRequest = {}) =>
  apiAction(api => api.AdminExamBlueprints.GetExamBlueprintOptions(req))

export type GetExamBlueprintOptionsRequest = InferEndpointRequest<
  typeof GetExamBlueprintOptionsEndpoint
>

export type GetExamBlueprintOptionsRes = Effect.Success<ReturnType<typeof getExamBlueprintOptions>>

export type GetExamBlueprintOptionsError = Effect.Error<ReturnType<typeof getExamBlueprintOptions>>

export const getManagedExamBlueprint = (req: GetManagedExamBlueprintRequest) =>
  apiAction(api => api.AdminExamBlueprints.GetManagedExamBlueprint(req))

export type GetManagedExamBlueprintRequest = InferEndpointRequest<
  typeof GetManagedExamBlueprintEndpoint
>

export type GetManagedExamBlueprintRes = Effect.Success<ReturnType<typeof getManagedExamBlueprint>>

export type GetManagedExamBlueprintError = Effect.Error<ReturnType<typeof getManagedExamBlueprint>>

export const getExamBlueprintPathPreview = (req: GetExamBlueprintPathPreviewRequest) =>
  apiAction(api => api.AdminExamBlueprints.GetExamBlueprintPathPreview(req))

export type GetExamBlueprintPathPreviewRequest = InferEndpointRequest<
  typeof GetExamBlueprintPathPreviewEndpoint
>

export type GetExamBlueprintPathPreviewRes = Effect.Success<
  ReturnType<typeof getExamBlueprintPathPreview>
>

export type GetExamBlueprintPathPreviewError = Effect.Error<
  ReturnType<typeof getExamBlueprintPathPreview>
>

export const publishExamBlueprint = (req: PublishExamBlueprintRequest) =>
  apiAction(api => api.AdminExamBlueprints.PublishExamBlueprint(req))

export type PublishExamBlueprintRequest = InferEndpointRequest<typeof PublishExamBlueprintEndpoint>

export type PublishExamBlueprintRes = Effect.Success<ReturnType<typeof publishExamBlueprint>>

export type PublishExamBlueprintError = Effect.Error<ReturnType<typeof publishExamBlueprint>>

export const publishExamBlueprintVersion = (req: PublishExamBlueprintVersionRequest) =>
  apiAction(api => api.AdminExamBlueprints.PublishExamBlueprintVersion(req))

export type PublishExamBlueprintVersionRequest = InferEndpointRequest<
  typeof PublishExamBlueprintVersionEndpoint
>

export type PublishExamBlueprintVersionRes = Effect.Success<
  ReturnType<typeof publishExamBlueprintVersion>
>

export type PublishExamBlueprintVersionError = Effect.Error<
  ReturnType<typeof publishExamBlueprintVersion>
>

export const assignExamBlueprint = (req: AssignExamBlueprintRequest) =>
  apiAction(api => api.AdminExamBlueprints.AssignExamBlueprint(req))

export type AssignExamBlueprintRequest = InferEndpointRequest<typeof AssignExamBlueprintEndpoint>

export type AssignExamBlueprintRes = Effect.Success<ReturnType<typeof assignExamBlueprint>>

export type AssignExamBlueprintError = Effect.Error<ReturnType<typeof assignExamBlueprint>>
