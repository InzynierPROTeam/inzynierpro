import type {
  ListWrittenQuestionsEndpoint,
  GetWrittenQuestionEndpoint,
  ListWrittenRevisionsEndpoint,
  GetWrittenRevisionEndpoint,
  ListQuestionPathChangesEndpoint,
  ListQuestionWorkItemsEndpoint,
  ListContentDocumentsEndpoint,
  ListContentPathsEndpoint,
  GetCatalogueDocumentFragmentEndpoint,
  GetCatalogueDocumentSectionsEndpoint,
  GetCatalogueDocumentPdfEndpoint,
} from '@inzpro/api-contracts/modules/content-catalogue/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listWrittenQuestions = (req: ListWrittenQuestionsRequest) =>
  apiAction(api => api.ContentCatalogue.ListWrittenQuestions(req))

export type ListWrittenQuestionsRequest = InferEndpointRequest<typeof ListWrittenQuestionsEndpoint>

export type ListWrittenQuestionsRes = Effect.Success<ReturnType<typeof listWrittenQuestions>>

export type ListWrittenQuestionsError = Effect.Error<ReturnType<typeof listWrittenQuestions>>

export const getWrittenQuestion = (req: GetWrittenQuestionRequest) =>
  apiAction(api => api.ContentCatalogue.GetWrittenQuestion(req))

export type GetWrittenQuestionRequest = InferEndpointRequest<typeof GetWrittenQuestionEndpoint>

export type GetWrittenQuestionRes = Effect.Success<ReturnType<typeof getWrittenQuestion>>

export type GetWrittenQuestionError = Effect.Error<ReturnType<typeof getWrittenQuestion>>

export const listWrittenRevisions = (req: ListWrittenRevisionsRequest) =>
  apiAction(api => api.ContentCatalogue.ListWrittenRevisions(req))

export type ListWrittenRevisionsRequest = InferEndpointRequest<typeof ListWrittenRevisionsEndpoint>

export type ListWrittenRevisionsRes = Effect.Success<ReturnType<typeof listWrittenRevisions>>

export type ListWrittenRevisionsError = Effect.Error<ReturnType<typeof listWrittenRevisions>>

export const getWrittenRevision = (req: GetWrittenRevisionRequest) =>
  apiAction(api => api.ContentCatalogue.GetWrittenRevision(req))

export type GetWrittenRevisionRequest = InferEndpointRequest<typeof GetWrittenRevisionEndpoint>

export type GetWrittenRevisionRes = Effect.Success<ReturnType<typeof getWrittenRevision>>

export type GetWrittenRevisionError = Effect.Error<ReturnType<typeof getWrittenRevision>>

export const listQuestionPathChanges = (req: ListQuestionPathChangesRequest) =>
  apiAction(api => api.ContentCatalogue.ListQuestionPathChanges(req))

export type ListQuestionPathChangesRequest = InferEndpointRequest<
  typeof ListQuestionPathChangesEndpoint
>

export type ListQuestionPathChangesRes = Effect.Success<ReturnType<typeof listQuestionPathChanges>>

export type ListQuestionPathChangesError = Effect.Error<ReturnType<typeof listQuestionPathChanges>>

export const listQuestionWorkItems = (req: ListQuestionWorkItemsRequest) =>
  apiAction(api => api.ContentCatalogue.ListQuestionWorkItems(req))

export type ListQuestionWorkItemsRequest = InferEndpointRequest<
  typeof ListQuestionWorkItemsEndpoint
>

export type ListQuestionWorkItemsRes = Effect.Success<ReturnType<typeof listQuestionWorkItems>>

export type ListQuestionWorkItemsError = Effect.Error<ReturnType<typeof listQuestionWorkItems>>

export const listContentDocuments = (req: ListContentDocumentsRequest) =>
  apiAction(api => api.ContentCatalogue.ListContentDocuments(req))

export type ListContentDocumentsRequest = InferEndpointRequest<typeof ListContentDocumentsEndpoint>

export type ListContentDocumentsRes = Effect.Success<ReturnType<typeof listContentDocuments>>

export type ListContentDocumentsError = Effect.Error<ReturnType<typeof listContentDocuments>>

export const listContentPaths = (req: ListContentPathsRequest) =>
  apiAction(api => api.ContentCatalogue.ListContentPaths(req))

export type ListContentPathsRequest = InferEndpointRequest<typeof ListContentPathsEndpoint>

export type ListContentPathsRes = Effect.Success<ReturnType<typeof listContentPaths>>

export type ListContentPathsError = Effect.Error<ReturnType<typeof listContentPaths>>

export const getCatalogueDocumentFragment = (req: GetCatalogueDocumentFragmentRequest) =>
  apiAction(api => api.ContentCatalogue.GetCatalogueDocumentFragment(req))

export type GetCatalogueDocumentFragmentRequest = InferEndpointRequest<
  typeof GetCatalogueDocumentFragmentEndpoint
>

export type GetCatalogueDocumentFragmentRes = Effect.Success<
  ReturnType<typeof getCatalogueDocumentFragment>
>

export type GetCatalogueDocumentFragmentError = Effect.Error<
  ReturnType<typeof getCatalogueDocumentFragment>
>

export const getCatalogueDocumentSections = (req: GetCatalogueDocumentSectionsRequest) =>
  apiAction(api => api.ContentCatalogue.GetCatalogueDocumentSections(req))

export type GetCatalogueDocumentSectionsRequest = InferEndpointRequest<
  typeof GetCatalogueDocumentSectionsEndpoint
>

export type GetCatalogueDocumentSectionsRes = Effect.Success<
  ReturnType<typeof getCatalogueDocumentSections>
>

export type GetCatalogueDocumentSectionsError = Effect.Error<
  ReturnType<typeof getCatalogueDocumentSections>
>

export const getCatalogueDocumentPdf = (req: GetCatalogueDocumentPdfRequest) =>
  apiAction(api => api.ContentCatalogue.GetCatalogueDocumentPdf(req))

export type GetCatalogueDocumentPdfRequest = InferEndpointRequest<
  typeof GetCatalogueDocumentPdfEndpoint
>

export type GetCatalogueDocumentPdfRes = Effect.Success<ReturnType<typeof getCatalogueDocumentPdf>>

export type GetCatalogueDocumentPdfError = Effect.Error<ReturnType<typeof getCatalogueDocumentPdf>>
