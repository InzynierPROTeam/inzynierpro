import type {
  AnalyzeEditionImpactEndpoint,
  StartEliBuildEndpoint,
  GetEliBuildEndpoint,
  ListDocumentsEndpoint,
  GetDocumentEndpoint,
  ListRelocationsEndpoint,
  ListEditionsEndpoint,
  GetEditionEndpoint,
  GetEditionSectionsEndpoint,
  CreateDocumentEndpoint,
  EditDocumentEndpoint,
  CreateEditionEndpoint,
  EditEditionEndpoint,
  SaveUnitEndpoint,
  RemoveUnitEndpoint,
  RecordRelocationEndpoint,
  PublishEditionEndpoint,
  DiscardEditionEndpoint,
  SetCurrentEditionEndpoint,
  ChangeEditionSharingEndpoint,
  RequestSourcePdfEndpoint,
  ConfirmSourcePdfEndpoint,
} from '@inzpro/api-contracts/modules/learning-content/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listDocuments = (req: ListDocumentsRequest) =>
  apiAction(api => api.AdminSources.ListDocuments(req))

export type ListDocumentsRequest = InferEndpointRequest<typeof ListDocumentsEndpoint>

export type ListDocumentsRes = Effect.Success<ReturnType<typeof listDocuments>>

export type ListDocumentsError = Effect.Error<ReturnType<typeof listDocuments>>

export const getDocument = (req: GetDocumentRequest) =>
  apiAction(api => api.AdminSources.GetDocument(req))

export type GetDocumentRequest = InferEndpointRequest<typeof GetDocumentEndpoint>

export type GetDocumentRes = Effect.Success<ReturnType<typeof getDocument>>

export type GetDocumentError = Effect.Error<ReturnType<typeof getDocument>>

export const listRelocations = (req: ListRelocationsRequest) =>
  apiAction(api => api.AdminSources.ListRelocations(req))

export type ListRelocationsRequest = InferEndpointRequest<typeof ListRelocationsEndpoint>

export type ListRelocationsRes = Effect.Success<ReturnType<typeof listRelocations>>

export type ListRelocationsError = Effect.Error<ReturnType<typeof listRelocations>>

export const listEditions = (req: ListEditionsRequest) =>
  apiAction(api => api.AdminSources.ListEditions(req))

export type ListEditionsRequest = InferEndpointRequest<typeof ListEditionsEndpoint>

export type ListEditionsRes = Effect.Success<ReturnType<typeof listEditions>>

export type ListEditionsError = Effect.Error<ReturnType<typeof listEditions>>

export const getEdition = (req: GetEditionRequest) =>
  apiAction(api => api.AdminSources.GetEdition(req))

export type GetEditionRequest = InferEndpointRequest<typeof GetEditionEndpoint>

export type GetEditionRes = Effect.Success<ReturnType<typeof getEdition>>

export type GetEditionError = Effect.Error<ReturnType<typeof getEdition>>

export const getEditionSections = (req: GetEditionSectionsRequest) =>
  apiAction(api => api.AdminSources.GetEditionSections(req))

export type GetEditionSectionsRequest = InferEndpointRequest<typeof GetEditionSectionsEndpoint>

export type GetEditionSectionsRes = Effect.Success<ReturnType<typeof getEditionSections>>

export type GetEditionSectionsError = Effect.Error<ReturnType<typeof getEditionSections>>

export const createDocument = (req: CreateDocumentRequest) =>
  apiAction(api => api.AdminSources.CreateDocument(req))

export type CreateDocumentRequest = InferEndpointRequest<typeof CreateDocumentEndpoint>

export type CreateDocumentRes = Effect.Success<ReturnType<typeof createDocument>>

export type CreateDocumentError = Effect.Error<ReturnType<typeof createDocument>>

export const editDocument = (req: EditDocumentRequest) =>
  apiAction(api => api.AdminSources.EditDocument(req))

export type EditDocumentRequest = InferEndpointRequest<typeof EditDocumentEndpoint>

export type EditDocumentRes = Effect.Success<ReturnType<typeof editDocument>>

export type EditDocumentError = Effect.Error<ReturnType<typeof editDocument>>

export const createEdition = (req: CreateEditionRequest) =>
  apiAction(api => api.AdminSources.CreateEdition(req))

export type CreateEditionRequest = InferEndpointRequest<typeof CreateEditionEndpoint>

export type CreateEditionRes = Effect.Success<ReturnType<typeof createEdition>>

export type CreateEditionError = Effect.Error<ReturnType<typeof createEdition>>

export const editEdition = (req: EditEditionRequest) =>
  apiAction(api => api.AdminSources.EditEdition(req))

export type EditEditionRequest = InferEndpointRequest<typeof EditEditionEndpoint>

export type EditEditionRes = Effect.Success<ReturnType<typeof editEdition>>

export type EditEditionError = Effect.Error<ReturnType<typeof editEdition>>

export const publishEdition = (req: PublishEditionRequest) =>
  apiAction(api => api.AdminSources.PublishEdition(req))

export type PublishEditionRequest = InferEndpointRequest<typeof PublishEditionEndpoint>

export type PublishEditionRes = Effect.Success<ReturnType<typeof publishEdition>>

export type PublishEditionError = Effect.Error<ReturnType<typeof publishEdition>>

export const discardEdition = (req: DiscardEditionRequest) =>
  apiAction(api => api.SourceEditorial.DiscardEdition(req))

export type DiscardEditionRequest = InferEndpointRequest<typeof DiscardEditionEndpoint>

export type DiscardEditionRes = Effect.Success<ReturnType<typeof discardEdition>>

export type DiscardEditionError = Effect.Error<ReturnType<typeof discardEdition>>

export const setCurrentEdition = (req: SetCurrentEditionRequest) =>
  apiAction(api => api.SourceEditorial.SetCurrentEdition(req))

export type SetCurrentEditionRequest = InferEndpointRequest<typeof SetCurrentEditionEndpoint>

export type SetCurrentEditionRes = Effect.Success<ReturnType<typeof setCurrentEdition>>

export type SetCurrentEditionError = Effect.Error<ReturnType<typeof setCurrentEdition>>

export const changeEditionSharing = (req: ChangeEditionSharingRequest) =>
  apiAction(api => api.AdminSources.ChangeEditionSharing(req))

export type ChangeEditionSharingRequest = InferEndpointRequest<typeof ChangeEditionSharingEndpoint>

export type ChangeEditionSharingRes = Effect.Success<ReturnType<typeof changeEditionSharing>>

export type ChangeEditionSharingError = Effect.Error<ReturnType<typeof changeEditionSharing>>

export const requestSourcePdf = (req: RequestSourcePdfRequest) =>
  apiAction(api => api.AdminSourcePdfs.RequestSourcePdf(req))

export type RequestSourcePdfRequest = InferEndpointRequest<typeof RequestSourcePdfEndpoint>

export type RequestSourcePdfRes = Effect.Success<ReturnType<typeof requestSourcePdf>>

export type RequestSourcePdfError = Effect.Error<ReturnType<typeof requestSourcePdf>>

export const confirmSourcePdf = (req: ConfirmSourcePdfRequest) =>
  apiAction(api => api.AdminSourcePdfs.ConfirmSourcePdf(req))

export type ConfirmSourcePdfRequest = InferEndpointRequest<typeof ConfirmSourcePdfEndpoint>

export type ConfirmSourcePdfRes = Effect.Success<ReturnType<typeof confirmSourcePdf>>

export type ConfirmSourcePdfError = Effect.Error<ReturnType<typeof confirmSourcePdf>>

export const startEliBuild = (req: StartEliBuildRequest) =>
  apiAction(api => api.AdminSources.StartEliBuild(req))

export type StartEliBuildRequest = InferEndpointRequest<typeof StartEliBuildEndpoint>

export type StartEliBuildRes = Effect.Success<ReturnType<typeof startEliBuild>>

export type StartEliBuildError = Effect.Error<ReturnType<typeof startEliBuild>>

export const getEliBuild = (req: GetEliBuildRequest) =>
  apiAction(api => api.AdminSources.GetEliBuild(req))

export type GetEliBuildRequest = InferEndpointRequest<typeof GetEliBuildEndpoint>

export type GetEliBuildRes = Effect.Success<ReturnType<typeof getEliBuild>>

export type GetEliBuildError = Effect.Error<ReturnType<typeof getEliBuild>>

export const saveUnit = (req: SaveUnitRequest) => apiAction(api => api.AdminSources.SaveUnit(req))

export type SaveUnitRequest = InferEndpointRequest<typeof SaveUnitEndpoint>

export type SaveUnitRes = Effect.Success<ReturnType<typeof saveUnit>>

export type SaveUnitError = Effect.Error<ReturnType<typeof saveUnit>>

export const removeUnit = (req: RemoveUnitRequest) =>
  apiAction(api => api.AdminSources.RemoveUnit(req))

export type RemoveUnitRequest = InferEndpointRequest<typeof RemoveUnitEndpoint>

export type RemoveUnitRes = Effect.Success<ReturnType<typeof removeUnit>>

export type RemoveUnitError = Effect.Error<ReturnType<typeof removeUnit>>

export const recordRelocation = (req: RecordRelocationRequest) =>
  apiAction(api => api.AdminSources.RecordRelocation(req))

export type RecordRelocationRequest = InferEndpointRequest<typeof RecordRelocationEndpoint>

export type RecordRelocationRes = Effect.Success<ReturnType<typeof recordRelocation>>

export type RecordRelocationError = Effect.Error<ReturnType<typeof recordRelocation>>

export const analyzeEditionImpact = (req: AnalyzeEditionImpactRequest) =>
  apiAction(api => api.SourceEditorial.AnalyzeEditionImpact(req))

export type AnalyzeEditionImpactRequest = InferEndpointRequest<typeof AnalyzeEditionImpactEndpoint>

export type AnalyzeEditionImpactRes = Effect.Success<ReturnType<typeof analyzeEditionImpact>>

export type AnalyzeEditionImpactError = Effect.Error<ReturnType<typeof analyzeEditionImpact>>
