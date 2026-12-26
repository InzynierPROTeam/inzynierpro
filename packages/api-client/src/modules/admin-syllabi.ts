import type {
  GetSyllabusOptionsEndpoint,
  CreateSyllabusSeriesEndpoint,
  ListSyllabusEditionsEndpoint,
  CreateSyllabusEditionEndpoint,
  GetSyllabusEditionEndpoint,
  SaveSyllabusInterpretationEndpoint,
  LookupCitationEndpoint,
  ReadSyllabusEditionEndpoint,
  GetScopedPathEndpoint,
  ReorderPathDocumentsEndpoint,
} from '@inzpro/api-contracts/modules/syllabi/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getSyllabusOptions = (req: GetSyllabusOptionsRequest = {}) =>
  apiAction(api => api.AdminSyllabi.GetSyllabusOptions(req))

export type GetSyllabusOptionsRequest = InferEndpointRequest<typeof GetSyllabusOptionsEndpoint>

export type GetSyllabusOptionsRes = Effect.Success<ReturnType<typeof getSyllabusOptions>>

export type GetSyllabusOptionsError = Effect.Error<ReturnType<typeof getSyllabusOptions>>

export const createSyllabusSeries = (req: CreateSyllabusSeriesRequest) =>
  apiAction(api => api.AdminSyllabi.CreateSyllabusSeries(req))

export type CreateSyllabusSeriesRequest = InferEndpointRequest<typeof CreateSyllabusSeriesEndpoint>

export type CreateSyllabusSeriesRes = Effect.Success<ReturnType<typeof createSyllabusSeries>>

export type CreateSyllabusSeriesError = Effect.Error<ReturnType<typeof createSyllabusSeries>>

export const listSyllabusEditions = (req: ListSyllabusEditionsRequest) =>
  apiAction(api => api.AdminSyllabi.ListSyllabusEditions(req))

export type ListSyllabusEditionsRequest = InferEndpointRequest<typeof ListSyllabusEditionsEndpoint>

export type ListSyllabusEditionsRes = Effect.Success<ReturnType<typeof listSyllabusEditions>>

export type ListSyllabusEditionsError = Effect.Error<ReturnType<typeof listSyllabusEditions>>

export const createSyllabusEdition = (req: CreateSyllabusEditionRequest) =>
  apiAction(api => api.AdminSyllabi.CreateSyllabusEdition(req))

export type CreateSyllabusEditionRequest = InferEndpointRequest<
  typeof CreateSyllabusEditionEndpoint
>

export type CreateSyllabusEditionRes = Effect.Success<ReturnType<typeof createSyllabusEdition>>

export type CreateSyllabusEditionError = Effect.Error<ReturnType<typeof createSyllabusEdition>>

export const getSyllabusEdition = (req: GetSyllabusEditionRequest) =>
  apiAction(api => api.AdminSyllabi.GetSyllabusEdition(req))

export type GetSyllabusEditionRequest = InferEndpointRequest<typeof GetSyllabusEditionEndpoint>

export type GetSyllabusEditionRes = Effect.Success<ReturnType<typeof getSyllabusEdition>>

export type GetSyllabusEditionError = Effect.Error<ReturnType<typeof getSyllabusEdition>>

export const saveSyllabusInterpretation = (req: SaveSyllabusInterpretationRequest) =>
  apiAction(api => api.AdminSyllabi.SaveSyllabusInterpretation(req))

export type SaveSyllabusInterpretationRequest = InferEndpointRequest<
  typeof SaveSyllabusInterpretationEndpoint
>

export type SaveSyllabusInterpretationRes = Effect.Success<
  ReturnType<typeof saveSyllabusInterpretation>
>

export type SaveSyllabusInterpretationError = Effect.Error<
  ReturnType<typeof saveSyllabusInterpretation>
>

export const lookupCitation = (req: LookupCitationRequest) =>
  apiAction(api => api.AdminSyllabi.LookupCitation(req))

export type LookupCitationRequest = InferEndpointRequest<typeof LookupCitationEndpoint>

export type LookupCitationRes = Effect.Success<ReturnType<typeof lookupCitation>>

export type LookupCitationError = Effect.Error<ReturnType<typeof lookupCitation>>

export const readSyllabusEdition = (req: ReadSyllabusEditionRequest) =>
  apiAction(api => api.AdminSyllabi.ReadSyllabusEdition(req))

export type ReadSyllabusEditionRequest = InferEndpointRequest<typeof ReadSyllabusEditionEndpoint>

export type ReadSyllabusEditionRes = Effect.Success<ReturnType<typeof readSyllabusEdition>>

export type ReadSyllabusEditionError = Effect.Error<ReturnType<typeof readSyllabusEdition>>

export const getScopedPath = (req: GetScopedPathRequest) =>
  apiAction(api => api.AdminSyllabi.GetScopedPath(req))

export type GetScopedPathRequest = InferEndpointRequest<typeof GetScopedPathEndpoint>

export type GetScopedPathRes = Effect.Success<ReturnType<typeof getScopedPath>>

export type GetScopedPathError = Effect.Error<ReturnType<typeof getScopedPath>>

export const reorderPathDocuments = (req: ReorderPathDocumentsRequest) =>
  apiAction(api => api.AdminSyllabi.ReorderPathDocuments(req))

export type ReorderPathDocumentsRequest = InferEndpointRequest<typeof ReorderPathDocumentsEndpoint>

export type ReorderPathDocumentsRes = Effect.Success<ReturnType<typeof reorderPathDocuments>>

export type ReorderPathDocumentsError = Effect.Error<ReturnType<typeof reorderPathDocuments>>
