import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { CatalogueDocumentMaterialNotFound } from '~api-contracts/modules/content-catalogue/errors.js'
import {
  CatalogueDocumentFragmentQuery,
  CatalogueDocumentParams,
  ContentDocumentsQuery,
  ContentPathsQuery,
  UnitSearchQuery,
} from '~api-contracts/modules/content-catalogue/requests.js'
import {
  CatalogueDocumentFragment,
  UnitMatchesResponse,
  ContentDocumentsResponse,
  ContentPathsResponse,
} from '~api-contracts/modules/content-catalogue/responses.js'
import { DocumentPdfResponse } from '~api-contracts/modules/learning-content/responses.js'
import { StaffPermissionRequired } from '~api-contracts/modules/staff/errors.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'

export const catalogueReadErrors = [InvalidRequest, StaffPermissionRequired] as const

export const ListContentDocumentsEndpoint = HttpApiEndpoint.get(
  'ListContentDocuments',
  '/admin/content/documents',
  {
    query: ContentDocumentsQuery,
    success: ContentDocumentsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const GetCatalogueDocumentFragmentEndpoint = HttpApiEndpoint.get(
  'GetCatalogueDocumentFragment',
  '/admin/content/documents/:documentId/fragment',
  {
    params: CatalogueDocumentParams,
    query: CatalogueDocumentFragmentQuery,
    success: CatalogueDocumentFragment,
    error: [...catalogueReadErrors, CatalogueDocumentMaterialNotFound],
  },
).middleware(AccountReadLimit)

export const GetCatalogueDocumentSectionsEndpoint = HttpApiEndpoint.get(
  'GetCatalogueDocumentSections',
  '/admin/content/documents/:documentId/sections',
  {
    params: CatalogueDocumentParams,
    success: CatalogueDocumentFragment,
    error: [...catalogueReadErrors, CatalogueDocumentMaterialNotFound],
  },
).middleware(AccountReadLimit)

export const GetCatalogueDocumentPdfEndpoint = HttpApiEndpoint.get(
  'GetCatalogueDocumentPdf',
  '/admin/content/documents/:documentId/pdf',
  {
    params: CatalogueDocumentParams,
    success: DocumentPdfResponse,
    error: [...catalogueReadErrors, CatalogueDocumentMaterialNotFound],
  },
).middleware(AccountReadLimit)

export const ListContentPathsEndpoint = HttpApiEndpoint.get(
  'ListContentPaths',
  '/admin/content/paths',
  {
    query: ContentPathsQuery,
    success: ContentPathsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const SearchDocumentUnitsEndpoint = HttpApiEndpoint.get(
  'SearchDocumentUnits',
  '/admin/content/documents/:documentId/search',
  {
    params: CatalogueDocumentParams,
    query: UnitSearchQuery,
    success: UnitMatchesResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ContentCatalogueApi = HttpApiGroup.make('ContentCatalogue')
  .add(SearchDocumentUnitsEndpoint)
  .add(ListContentDocumentsEndpoint)
  .add(GetCatalogueDocumentFragmentEndpoint)
  .add(GetCatalogueDocumentSectionsEndpoint)
  .add(GetCatalogueDocumentPdfEndpoint)
  .add(ListContentPathsEndpoint)
  .middleware(Authentication)
