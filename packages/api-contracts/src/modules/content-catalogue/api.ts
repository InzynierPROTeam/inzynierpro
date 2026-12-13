import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { DocumentPdfResponse } from '~api-contracts/modules/learning-content/responses.js'
import { StaffPermissionRequired } from '~api-contracts/modules/staff/errors.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import { CatalogueDocumentMaterialNotFound, CatalogueQuestionNotFound } from './errors.js'
import {
  CatalogueDocumentFragmentQuery,
  CatalogueDocumentParams,
  CatalogueQuestionParams,
  CatalogueRevisionParams,
  ContentDocumentsQuery,
  ContentPathsQuery,
  WrittenQuestionCatalogueQuery,
} from './requests.js'
import {
  CatalogueDocumentFragment,
  ContentDocumentsResponse,
  ContentPathsResponse,
  QuestionPathChangesResponse,
  QuestionWorkItemsResponse,
  WrittenQuestionCatalogueResponse,
  WrittenQuestionDetails,
  WrittenRevision,
  WrittenRevisionsResponse,
} from './responses.js'

const readErrors = [
  InternalServerError,
  RateLimitExceeded,
  InvalidRequest,
  StaffPermissionRequired,
] as const

export const ListWrittenQuestionsEndpoint = HttpApiEndpoint.get(
  'ListWrittenQuestions',
  '/admin/written-questions',
  {
    query: WrittenQuestionCatalogueQuery,
    success: WrittenQuestionCatalogueResponse,
    error: readErrors,
  },
)

export const GetWrittenQuestionEndpoint = HttpApiEndpoint.get(
  'GetWrittenQuestion',
  '/admin/written-questions/:questionId',
  {
    params: CatalogueQuestionParams,
    success: WrittenQuestionDetails,
    error: [...readErrors, CatalogueQuestionNotFound],
  },
)

export const ListWrittenRevisionsEndpoint = HttpApiEndpoint.get(
  'ListWrittenRevisions',
  '/admin/written-questions/:questionId/revisions',
  {
    params: CatalogueQuestionParams,
    query: OffsetPagination,
    success: WrittenRevisionsResponse,
    error: readErrors,
  },
)

export const GetWrittenRevisionEndpoint = HttpApiEndpoint.get(
  'GetWrittenRevision',
  '/admin/written-questions/:questionId/revisions/:revisionId',
  {
    params: CatalogueRevisionParams,
    success: WrittenRevision,
    error: [...readErrors, CatalogueQuestionNotFound],
  },
)

export const ListQuestionPathChangesEndpoint = HttpApiEndpoint.get(
  'ListQuestionPathChanges',
  '/admin/written-questions/:questionId/path-changes',
  {
    params: CatalogueQuestionParams,
    query: OffsetPagination,
    success: QuestionPathChangesResponse,
    error: readErrors,
  },
)

export const ListQuestionWorkItemsEndpoint = HttpApiEndpoint.get(
  'ListQuestionWorkItems',
  '/admin/written-questions/:questionId/work-items',
  {
    params: CatalogueQuestionParams,
    query: OffsetPagination,
    success: QuestionWorkItemsResponse,
    error: readErrors,
  },
)

export const ListContentDocumentsEndpoint = HttpApiEndpoint.get(
  'ListContentDocuments',
  '/admin/content/documents',
  {
    query: ContentDocumentsQuery,
    success: ContentDocumentsResponse,
    error: readErrors,
  },
)

export const GetCatalogueDocumentFragmentEndpoint = HttpApiEndpoint.get(
  'GetCatalogueDocumentFragment',
  '/admin/content/documents/:documentId/fragment',
  {
    params: CatalogueDocumentParams,
    query: CatalogueDocumentFragmentQuery,
    success: CatalogueDocumentFragment,
    error: [...readErrors, CatalogueDocumentMaterialNotFound],
  },
)

export const GetCatalogueDocumentSectionsEndpoint = HttpApiEndpoint.get(
  'GetCatalogueDocumentSections',
  '/admin/content/documents/:documentId/sections',
  {
    params: CatalogueDocumentParams,
    success: CatalogueDocumentFragment,
    error: [...readErrors, CatalogueDocumentMaterialNotFound],
  },
)

export const GetCatalogueDocumentPdfEndpoint = HttpApiEndpoint.get(
  'GetCatalogueDocumentPdf',
  '/admin/content/documents/:documentId/pdf',
  {
    params: CatalogueDocumentParams,
    success: DocumentPdfResponse,
    error: [...readErrors, CatalogueDocumentMaterialNotFound],
  },
)

export const ListContentPathsEndpoint = HttpApiEndpoint.get(
  'ListContentPaths',
  '/admin/content/paths',
  {
    query: ContentPathsQuery,
    success: ContentPathsResponse,
    error: readErrors,
  },
)

export const ContentCatalogueApi = HttpApiGroup.make('ContentCatalogue')
  .add(ListWrittenQuestionsEndpoint)
  .add(GetWrittenQuestionEndpoint)
  .add(ListWrittenRevisionsEndpoint)
  .add(GetWrittenRevisionEndpoint)
  .add(ListQuestionPathChangesEndpoint)
  .add(ListQuestionWorkItemsEndpoint)
  .add(ListContentDocumentsEndpoint)
  .add(GetCatalogueDocumentFragmentEndpoint)
  .add(GetCatalogueDocumentSectionsEndpoint)
  .add(GetCatalogueDocumentPdfEndpoint)
  .add(ListContentPathsEndpoint)
  .middleware(Authentication)
