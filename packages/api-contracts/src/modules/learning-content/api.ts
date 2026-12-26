import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { CatalogueDocumentParams } from '~api-contracts/modules/content-catalogue/requests.js'
import {
  ContentUploadNotFound,
  ContentUploadRejected,
  DocumentDownloadNotAllowed,
  ReferenceDocumentNotFound,
  RelocationRefused,
  UnitRelocationRecorded,
  EditionInUse,
} from '~api-contracts/modules/learning-content/errors.js'
import {
  SaveUnitPayload,
  RemoveUnitPayload,
  RecordRelocationPayload,
  EditionPayload,
  EditionParams,
  EliBuildParams,
  AnalyzeEditionImpactPayload,
  StartEliBuildPayload,
  EditionSharingPayload,
  SourceDocumentPayload,
  SourceDocumentsQuery,
  SourcePdfUploadPayload,
  ContentUploadParams,
  GetReferenceDocumentParams,
  DocumentEditionQuery,
  GetReferenceDocumentsParams,
  LinkedQuestionsQuery,
  RequestContentUploadPayload,
} from '~api-contracts/modules/learning-content/requests.js'
import {
  ContentUpload,
  DocumentPackageCandidatesResponse,
  DocumentPdfResponse,
  DocumentPdfDownloadResponse,
  DocumentQuestionCountsResponse,
  DocumentSectionsResponse,
  LinkedOralQuestionsResponse,
  LinkedWrittenQuestionsResponse,
  ReferenceDocumentResponse,
  PathScopeResponse,
  ReferenceDocumentsResponse,
  UploadedImage,
} from '~api-contracts/modules/learning-content/responses.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { StaffPermissionRequired } from '~api-contracts/modules/staff/errors.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { OffsetPagination, CursorPagination } from '~api-contracts/utils/pagination.js'

import { EliBuildNotFound, SourceConflict } from './errors.js'
import * as Responses from './responses.js'

export const GetPathScopeEndpoint = HttpApiEndpoint.get(
  'GetPathScope',
  '/paths/:qualificationPathId/scope',
  {
    params: GetReferenceDocumentsParams,
    success: PathScopeResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetReferenceDocumentsEndpoint = HttpApiEndpoint.get(
  'GetReferenceDocuments',
  '/paths/:qualificationPathId/documents',
  {
    params: GetReferenceDocumentsParams,
    query: CursorPagination,
    success: ReferenceDocumentsResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetReferenceDocumentEndpoint = HttpApiEndpoint.get(
  'GetReferenceDocument',
  '/paths/:qualificationPathId/documents/:code',
  {
    params: GetReferenceDocumentParams,
    query: DocumentEditionQuery,
    success: ReferenceDocumentResponse,
    error: [PathAccessDenied, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetDocumentSectionsEndpoint = HttpApiEndpoint.get(
  'GetDocumentSections',
  '/paths/:qualificationPathId/documents/:code/sections',
  {
    params: GetReferenceDocumentParams,
    query: DocumentEditionQuery,
    success: DocumentSectionsResponse,
    error: [PathAccessDenied, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetDocumentPdfEndpoint = HttpApiEndpoint.get(
  'GetDocumentPdf',
  '/paths/:qualificationPathId/documents/:code/pdf',
  {
    params: GetReferenceDocumentParams,
    query: DocumentEditionQuery,
    success: DocumentPdfResponse,
    error: [PathAccessDenied, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetDocumentPdfDownloadEndpoint = HttpApiEndpoint.get(
  'GetDocumentPdfDownload',
  '/paths/:qualificationPathId/documents/:code/pdf/download',
  {
    params: GetReferenceDocumentParams,
    query: DocumentEditionQuery,
    success: DocumentPdfDownloadResponse,
    error: [PathAccessDenied, ReferenceDocumentNotFound, DocumentDownloadNotAllowed],
  },
).middleware(AccountReadLimit)

export const GetDocumentPackageCandidatesEndpoint = HttpApiEndpoint.get(
  'GetDocumentPackageCandidates',
  '/paths/:qualificationPathId/document-package',
  {
    params: GetReferenceDocumentsParams,
    success: DocumentPackageCandidatesResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetDocumentQuestionCountsEndpoint = HttpApiEndpoint.get(
  'GetDocumentQuestionCounts',
  '/paths/:qualificationPathId/documents/:code/question-counts',
  {
    params: GetReferenceDocumentParams,
    query: DocumentEditionQuery,
    success: DocumentQuestionCountsResponse,
    error: [PathAccessDenied, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetLinkedWrittenQuestionsEndpoint = HttpApiEndpoint.get(
  'GetLinkedWrittenQuestions',
  '/paths/:qualificationPathId/documents/:code/written-questions',
  {
    params: GetReferenceDocumentParams,
    query: LinkedQuestionsQuery,
    success: LinkedWrittenQuestionsResponse,
    error: [InvalidRequest, PathAccessDenied, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetLinkedOralQuestionsEndpoint = HttpApiEndpoint.get(
  'GetLinkedOralQuestions',
  '/paths/:qualificationPathId/documents/:code/oral-questions',
  {
    params: GetReferenceDocumentParams,
    query: LinkedQuestionsQuery,
    success: LinkedOralQuestionsResponse,
    error: [InvalidRequest, PathAccessDenied, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const SourcesApi = HttpApiGroup.make('Sources')
  .add(GetPathScopeEndpoint)
  .add(GetReferenceDocumentsEndpoint)
  .add(GetReferenceDocumentEndpoint)
  .add(GetDocumentSectionsEndpoint)
  .add(GetDocumentPdfEndpoint)
  .add(GetDocumentPdfDownloadEndpoint)
  .add(GetDocumentPackageCandidatesEndpoint)
  .middleware(Authentication)
  .prefix('/sources')

export const LinkedQuestionsApi = HttpApiGroup.make('LinkedQuestions')
  .add(GetDocumentQuestionCountsEndpoint)
  .add(GetLinkedWrittenQuestionsEndpoint)
  .add(GetLinkedOralQuestionsEndpoint)
  .middleware(Authentication)
  .prefix('/sources')

export const RequestContentUploadEndpoint = HttpApiEndpoint.post(
  'RequestContentUpload',
  '/uploads',
  {
    payload: RequestContentUploadPayload,
    success: ContentUpload,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountWriteLimit)

export const ConfirmContentUploadEndpoint = HttpApiEndpoint.post(
  'ConfirmContentUpload',
  '/uploads/:assetId/confirmation',
  {
    params: ContentUploadParams,
    success: UploadedImage,
    error: [InvalidRequest, StaffPermissionRequired, ContentUploadNotFound, ContentUploadRejected],
  },
).middleware(AccountWriteLimit)

export const ContentAssetsApi = HttpApiGroup.make('ContentAssets')
  .add(RequestContentUploadEndpoint)
  .add(ConfirmContentUploadEndpoint)
  .middleware(Authentication)
  .prefix('/admin/content-assets')

export const staffOperationErrors = [InvalidRequest, StaffPermissionRequired] as const

export const ListDocumentsEndpoint = HttpApiEndpoint.get('ListDocuments', '/documents', {
  query: SourceDocumentsQuery,
  success: Responses.SourceDocuments,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const GetDocumentEndpoint = HttpApiEndpoint.get('GetDocument', '/documents/:documentId', {
  params: CatalogueDocumentParams,
  success: Responses.SourceDocument,
  error: [...staffOperationErrors, ReferenceDocumentNotFound],
}).middleware(AccountReadLimit)

export const CreateDocumentEndpoint = HttpApiEndpoint.post('CreateDocument', '/documents', {
  payload: SourceDocumentPayload,
  success: Responses.SavedDocument,
  error: [...staffOperationErrors, SourceConflict],
}).middleware(AccountWriteLimit)

export const EditDocumentEndpoint = HttpApiEndpoint.put('EditDocument', '/documents/:documentId', {
  params: CatalogueDocumentParams,
  payload: SourceDocumentPayload,
  success: Responses.SavedDocument,
  error: [...staffOperationErrors, SourceConflict, ReferenceDocumentNotFound],
}).middleware(AccountWriteLimit)

export const ListRelocationsEndpoint = HttpApiEndpoint.get(
  'ListRelocations',
  '/editions/:editionId/relocations',
  {
    params: EditionParams,
    query: OffsetPagination,
    success: Responses.EditionRelocations,
    error: [...staffOperationErrors, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const ListEditionsEndpoint = HttpApiEndpoint.get(
  'ListEditions',
  '/documents/:documentId/editions',
  {
    params: CatalogueDocumentParams,
    query: OffsetPagination,
    success: Responses.SourceEditions,
    error: [...staffOperationErrors, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetEditionEndpoint = HttpApiEndpoint.get('GetEdition', '/editions/:editionId', {
  params: EditionParams,
  success: Responses.SourceEdition,
  error: [...staffOperationErrors, ReferenceDocumentNotFound],
}).middleware(AccountReadLimit)

export const GetEditionSectionsEndpoint = HttpApiEndpoint.get(
  'GetEditionSections',
  '/editions/:editionId/sections',
  {
    params: EditionParams,
    success: Responses.EditionTree,
    error: [...staffOperationErrors, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const CreateEditionEndpoint = HttpApiEndpoint.post(
  'CreateEdition',
  '/documents/:documentId/editions',
  {
    params: CatalogueDocumentParams,
    payload: EditionPayload,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict],
  },
).middleware(AccountWriteLimit)

export const EditEditionEndpoint = HttpApiEndpoint.put('EditEdition', '/editions/:editionId', {
  params: EditionParams,
  payload: EditionPayload,
  success: Responses.SavedEdition,
  error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict],
}).middleware(AccountWriteLimit)

export const SaveUnitEndpoint = HttpApiEndpoint.put('SaveUnit', '/editions/:editionId/sections', {
  params: EditionParams,
  payload: SaveUnitPayload,
  success: Responses.SavedEdition,
  error: [
    ...staffOperationErrors,
    ReferenceDocumentNotFound,
    SourceConflict,
    UnitRelocationRecorded,
  ],
}).middleware(AccountWriteLimit)

export const RemoveUnitEndpoint = HttpApiEndpoint.post(
  'RemoveUnit',
  '/editions/:editionId/sections/remove',
  {
    params: EditionParams,
    payload: RemoveUnitPayload,
    success: Responses.SavedEdition,
    error: [
      ...staffOperationErrors,
      ReferenceDocumentNotFound,
      SourceConflict,
      UnitRelocationRecorded,
    ],
  },
).middleware(AccountWriteLimit)

export const RecordRelocationEndpoint = HttpApiEndpoint.post(
  'RecordRelocation',
  '/editions/:editionId/relocations',
  {
    params: EditionParams,
    payload: RecordRelocationPayload,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict, RelocationRefused],
  },
).middleware(AccountWriteLimit)

export const PublishEditionEndpoint = HttpApiEndpoint.post(
  'PublishEdition',
  '/editions/:editionId/publish',
  {
    params: EditionParams,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict],
  },
).middleware(AccountWriteLimit)

export const DiscardEditionEndpoint = HttpApiEndpoint.delete(
  'DiscardEdition',
  '/editions/:editionId',
  {
    params: EditionParams,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict, EditionInUse],
  },
).middleware(AccountWriteLimit)

export const SetCurrentEditionEndpoint = HttpApiEndpoint.post(
  'SetCurrentEdition',
  '/editions/:editionId/current',
  {
    params: EditionParams,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict],
  },
).middleware(AccountWriteLimit)

export const ChangeEditionSharingEndpoint = HttpApiEndpoint.put(
  'ChangeEditionSharing',
  '/editions/:editionId/sharing',
  {
    params: EditionParams,
    payload: EditionSharingPayload,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict],
  },
).middleware(AccountWriteLimit)

export const RequestSourcePdfEndpoint = HttpApiEndpoint.post('RequestSourcePdf', '/uploads', {
  payload: SourcePdfUploadPayload,
  success: ContentUpload,
  error: staffOperationErrors,
}).middleware(AccountWriteLimit)

export const ConfirmSourcePdfEndpoint = HttpApiEndpoint.post(
  'ConfirmSourcePdf',
  '/uploads/:assetId/confirmation',
  {
    params: ContentUploadParams,
    success: Responses.UploadedPdf,
    error: [...staffOperationErrors, ContentUploadNotFound, ContentUploadRejected],
  },
).middleware(AccountWriteLimit)

export const StartEliBuildEndpoint = HttpApiEndpoint.post('StartEliBuild', '/eli-builds', {
  payload: StartEliBuildPayload,
  success: Responses.StartedEliBuild,
  error: staffOperationErrors,
}).middleware(AccountWriteLimit)

export const GetEliBuildEndpoint = HttpApiEndpoint.get('GetEliBuild', '/eli-builds/:buildId', {
  params: EliBuildParams,
  success: Responses.EliBuild,
  error: [...staffOperationErrors, EliBuildNotFound],
}).middleware(AccountReadLimit)

export const AnalyzeEditionImpactEndpoint = HttpApiEndpoint.post(
  'AnalyzeEditionImpact',
  '/edition-impact',
  {
    payload: AnalyzeEditionImpactPayload,
    success: Responses.SavedEdition,
    error: [...staffOperationErrors, ReferenceDocumentNotFound, SourceConflict],
  },
).middleware(AccountWriteLimit)

export const AdminSourcesApi = HttpApiGroup.make('AdminSources')
  .add(StartEliBuildEndpoint)
  .add(GetEliBuildEndpoint)
  .add(ListDocumentsEndpoint)
  .add(GetDocumentEndpoint)
  .add(CreateDocumentEndpoint)
  .add(EditDocumentEndpoint)
  .add(ListRelocationsEndpoint)
  .add(ListEditionsEndpoint)
  .add(GetEditionEndpoint)
  .add(GetEditionSectionsEndpoint)
  .add(CreateEditionEndpoint)
  .add(EditEditionEndpoint)
  .add(SaveUnitEndpoint)
  .add(RemoveUnitEndpoint)
  .add(RecordRelocationEndpoint)
  .add(PublishEditionEndpoint)
  .add(ChangeEditionSharingEndpoint)
  .middleware(Authentication)
  .prefix('/admin/sources')

export const AdminSourcePdfsApi = HttpApiGroup.make('AdminSourcePdfs')
  .add(RequestSourcePdfEndpoint)
  .add(ConfirmSourcePdfEndpoint)
  .middleware(Authentication)
  .prefix('/admin/sources')

export const SourceEditorialApi = HttpApiGroup.make('SourceEditorial')
  .add(SetCurrentEditionEndpoint)
  .add(DiscardEditionEndpoint)
  .add(AnalyzeEditionImpactEndpoint)
  .middleware(Authentication)
  .prefix('/admin/sources')
