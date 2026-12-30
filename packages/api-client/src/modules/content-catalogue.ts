import {
  type GetCatalogueDocumentFragmentEndpoint,
  type GetCatalogueDocumentPdfEndpoint,
  type GetCatalogueDocumentSectionsEndpoint,
  type SearchDocumentUnitsEndpoint,
  type ListContentDocumentsEndpoint,
  type ListContentPathsEndpoint,
} from '@inzpro/api-contracts/modules/content-catalogue/api'
import { type Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import { type InferEndpointRequest } from '~api-client/lib/types.js'

export const searchDocumentUnits = (req: SearchDocumentUnitsRequest) =>
  apiAction(api => api.ContentCatalogue.SearchDocumentUnits(req))

export type SearchDocumentUnitsRequest = InferEndpointRequest<typeof SearchDocumentUnitsEndpoint>

export type SearchDocumentUnitsRes = Effect.Success<ReturnType<typeof searchDocumentUnits>>

export type SearchDocumentUnitsError = Effect.Error<ReturnType<typeof searchDocumentUnits>>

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
