import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  ContentUploadNotFound,
  ContentUploadRejected,
  DocumentDownloadNotAllowed,
  QuestionDocumentNotFound,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  ReferenceDocumentNotFound,
  WrittenDraftConflict,
  WrittenQuestionNotFound,
} from '~api-contracts/modules/learning-content/errors.js'
import {
  ContentUploadParams,
  CreateWrittenQuestionPayload,
  DiscardWrittenDraftQuery,
  GetReferenceDocumentParams,
  GetReferenceDocumentsParams,
  LinkedQuestionsQuery,
  RequestContentUploadPayload,
  SaveWrittenDraftPayload,
  SetWrittenQuestionPathsPayload,
  WrittenDraftParams,
  WrittenQuestionParams,
} from '~api-contracts/modules/learning-content/requests.js'
import {
  ContentUpload,
  DiscardedWrittenDraft,
  DocumentPackageCandidatesResponse,
  DocumentPdfResponse,
  DocumentQuestionCountsResponse,
  DocumentSectionsResponse,
  LinkedOralQuestionsResponse,
  LinkedWrittenQuestionsResponse,
  ReferenceDocumentResponse,
  ReferenceDocumentsResponse,
  UploadedImage,
  WrittenDraftRef,
} from '~api-contracts/modules/learning-content/responses.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { StaffPermissionRequired } from '~api-contracts/modules/staff/errors.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const GetReferenceDocumentsEndpoint = HttpApiEndpoint.get(
  'GetReferenceDocuments',
  '/paths/:qualificationPathId/documents',
  {
    params: GetReferenceDocumentsParams,
    query: CursorPagination,
    success: ReferenceDocumentsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetReferenceDocumentEndpoint = HttpApiEndpoint.get(
  'GetReferenceDocument',
  '/paths/:qualificationPathId/documents/:code',
  {
    params: GetReferenceDocumentParams,
    success: ReferenceDocumentResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, ReferenceDocumentNotFound],
  },
)

export const GetDocumentSectionsEndpoint = HttpApiEndpoint.get(
  'GetDocumentSections',
  '/paths/:qualificationPathId/documents/:code/sections',
  {
    params: GetReferenceDocumentParams,
    success: DocumentSectionsResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, ReferenceDocumentNotFound],
  },
)

export const GetDocumentPdfEndpoint = HttpApiEndpoint.get(
  'GetDocumentPdf',
  '/paths/:qualificationPathId/documents/:code/pdf',
  {
    params: GetReferenceDocumentParams,
    success: DocumentPdfResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, ReferenceDocumentNotFound],
  },
)

export const GetDocumentPdfDownloadEndpoint = HttpApiEndpoint.get(
  'GetDocumentPdfDownload',
  '/paths/:qualificationPathId/documents/:code/pdf/download',
  {
    params: GetReferenceDocumentParams,
    success: DocumentPdfResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      ReferenceDocumentNotFound,
      DocumentDownloadNotAllowed,
    ],
  },
)

export const GetDocumentPackageCandidatesEndpoint = HttpApiEndpoint.get(
  'GetDocumentPackageCandidates',
  '/paths/:qualificationPathId/document-package',
  {
    params: GetReferenceDocumentsParams,
    success: DocumentPackageCandidatesResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetDocumentQuestionCountsEndpoint = HttpApiEndpoint.get(
  'GetDocumentQuestionCounts',
  '/paths/:qualificationPathId/documents/:code/question-counts',
  {
    params: GetReferenceDocumentParams,
    success: DocumentQuestionCountsResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, ReferenceDocumentNotFound],
  },
)

export const GetLinkedWrittenQuestionsEndpoint = HttpApiEndpoint.get(
  'GetLinkedWrittenQuestions',
  '/paths/:qualificationPathId/documents/:code/written-questions',
  {
    params: GetReferenceDocumentParams,
    query: LinkedQuestionsQuery,
    success: LinkedWrittenQuestionsResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      ReferenceDocumentNotFound,
    ],
  },
)

export const GetLinkedOralQuestionsEndpoint = HttpApiEndpoint.get(
  'GetLinkedOralQuestions',
  '/paths/:qualificationPathId/documents/:code/oral-questions',
  {
    params: GetReferenceDocumentParams,
    query: LinkedQuestionsQuery,
    success: LinkedOralQuestionsResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      ReferenceDocumentNotFound,
    ],
  },
)

export const SourcesApi = HttpApiGroup.make('Sources')
  .add(GetReferenceDocumentsEndpoint)
  .add(GetReferenceDocumentEndpoint)
  .add(GetDocumentSectionsEndpoint)
  .add(GetDocumentPdfEndpoint)
  .add(GetDocumentPdfDownloadEndpoint)
  .add(GetDocumentPackageCandidatesEndpoint)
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
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const ConfirmContentUploadEndpoint = HttpApiEndpoint.post(
  'ConfirmContentUpload',
  '/uploads/:assetId/confirmation',
  {
    params: ContentUploadParams,
    success: UploadedImage,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      ContentUploadNotFound,
      ContentUploadRejected,
    ],
  },
)

export const ContentAssetsApi = HttpApiGroup.make('ContentAssets')
  .add(RequestContentUploadEndpoint)
  .add(ConfirmContentUploadEndpoint)
  .middleware(Authentication)
  .prefix('/admin/content-assets')

const staffWriteErrors = [
  InternalServerError,
  RateLimitExceeded,
  InvalidRequest,
  StaffPermissionRequired,
] as const

export const CreateWrittenQuestionEndpoint = HttpApiEndpoint.post(
  'CreateWrittenQuestion',
  '/admin/written-questions',
  {
    payload: CreateWrittenQuestionPayload,
    success: WrittenDraftRef,
    error: [
      ...staffWriteErrors,
      QuestionDocumentNotFound,
      QuestionPathUnavailable,
      QuestionImageUnknown,
    ],
  },
)

export const OpenWrittenDraftEndpoint = HttpApiEndpoint.post(
  'OpenWrittenDraft',
  '/admin/written-questions/:questionId/draft',
  {
    params: WrittenQuestionParams,
    success: WrittenDraftRef,
    error: [...staffWriteErrors, WrittenQuestionNotFound],
  },
)

export const SaveWrittenDraftEndpoint = HttpApiEndpoint.put(
  'SaveWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId',
  {
    params: WrittenDraftParams,
    payload: SaveWrittenDraftPayload,
    success: WrittenDraftRef,
    error: [
      ...staffWriteErrors,
      WrittenQuestionNotFound,
      WrittenDraftConflict,
      QuestionImageUnknown,
    ],
  },
)

export const DiscardWrittenDraftEndpoint = HttpApiEndpoint.delete(
  'DiscardWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId',
  {
    params: WrittenDraftParams,
    query: DiscardWrittenDraftQuery,
    success: DiscardedWrittenDraft,
    error: [...staffWriteErrors, WrittenQuestionNotFound, WrittenDraftConflict],
  },
)

export const SetWrittenQuestionPathsEndpoint = HttpApiEndpoint.put(
  'SetWrittenQuestionPaths',
  '/admin/written-questions/:questionId/paths',
  {
    params: WrittenQuestionParams,
    payload: SetWrittenQuestionPathsPayload,
    error: [...staffWriteErrors, WrittenQuestionNotFound, QuestionPathUnavailable],
  },
)

export const WrittenDraftsApi = HttpApiGroup.make('WrittenDrafts')
  .add(CreateWrittenQuestionEndpoint)
  .add(OpenWrittenDraftEndpoint)
  .add(SaveWrittenDraftEndpoint)
  .add(DiscardWrittenDraftEndpoint)
  .add(SetWrittenQuestionPathsEndpoint)
  .middleware(Authentication)
