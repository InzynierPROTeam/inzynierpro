import {
  type GetCatalogueDocumentFragmentRequest,
  type GetCatalogueDocumentPdfRequest,
  type GetCatalogueDocumentSectionsRequest,
  type SearchDocumentUnitsRequest,
  type ListContentDocumentsRequest,
  type ListContentPathsRequest,
  getCatalogueDocumentFragment,
  getCatalogueDocumentPdf,
  getCatalogueDocumentSections,
  searchDocumentUnits,
  listContentDocuments,
  listContentPaths,
} from '@inzpro/api-client/modules/content-catalogue'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { contentCatalogueKeys } from './keys.js'

export const searchDocumentUnitsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: SearchDocumentUnitsRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.searchDocumentUnits(userId, req),
    searchDocumentUnits(req),
    httpClient,
  )

export const listContentDocumentsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListContentDocumentsRequest = { query: {} },
) =>
  effectQueryOptions(
    contentCatalogueKeys.listContentDocuments(userId, req),
    listContentDocuments(req),
    httpClient,
  )

export const listContentPathsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListContentPathsRequest = { query: {} },
) =>
  effectQueryOptions(
    contentCatalogueKeys.listContentPaths(userId, req),
    listContentPaths(req),
    httpClient,
  )

export const getCatalogueDocumentFragmentQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCatalogueDocumentFragmentRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getCatalogueDocumentFragment(userId, req),
    getCatalogueDocumentFragment(req),
    httpClient,
  )

export const getCatalogueDocumentSectionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCatalogueDocumentSectionsRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getCatalogueDocumentSections(userId, req),
    getCatalogueDocumentSections(req),
    httpClient,
  )

export const getCatalogueDocumentPdfQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCatalogueDocumentPdfRequest,
) =>
  effectQueryOptions(
    contentCatalogueKeys.getCatalogueDocumentPdf(userId, req),
    getCatalogueDocumentPdf(req),
    httpClient,
  )
