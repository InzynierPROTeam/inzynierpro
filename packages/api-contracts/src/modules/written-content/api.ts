import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { catalogueReadErrors } from '~api-contracts/modules/content-catalogue/api.js'
import { CatalogueQuestionNotFound } from '~api-contracts/modules/content-catalogue/errors.js'
import { QuestionWorkItemsResponse } from '~api-contracts/modules/content-catalogue/responses.js'
import { CompatibilityCheckRequired } from '~api-contracts/modules/content-proposals/errors.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import {
  ChangeKindMismatch,
  DraftVerificationOutdated,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
} from '~api-contracts/modules/learning-content/errors.js'
import { OpenDraftQuery } from '~api-contracts/modules/learning-content/requests.js'
import {
  DiscardDraftQuery,
  ReleaseDraftPayload,
  PublishDraftPayload,
  SetQuestionPathsPayload,
  VerifyDraftPayload,
  WithdrawRevisionPayload,
} from '~api-contracts/modules/learning-content/requests.js'
import { PublishDraftResponse } from '~api-contracts/modules/learning-content/responses.js'
import { DiscardedDraft } from '~api-contracts/modules/learning-content/responses.js'
import { WorkConflict } from '~api-contracts/modules/work-items/errors.js'
import {
  QuestionDocumentNotFound,
  WrittenDraftConflict,
  WrittenDraftContentInvalid,
  WrittenDraftNotVerified,
  WrittenDraftVerificationMismatch,
  WrittenDraftNeedsReview,
  WrittenQuestionNotFound,
  WrittenRevisionNotWithdrawable,
} from '~api-contracts/modules/written-content/errors.js'
import {
  CreateWrittenQuestionPayload,
  SaveWrittenDraftPayload,
  WrittenDraftParams,
  WrittenQuestionCatalogueQuery,
  WrittenQuestionParams,
} from '~api-contracts/modules/written-content/requests.js'
import {
  WrittenDraftRef,
  WrittenPathChangesResponse,
  WrittenQuestionCatalogueResponse,
  WrittenQuestionDetails,
  WrittenRevision,
  WrittenRevisionsResponse,
} from '~api-contracts/modules/written-content/responses.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

export const ListWrittenQuestionsEndpoint = HttpApiEndpoint.get(
  'ListWrittenQuestions',
  '/admin/written-questions',
  {
    query: WrittenQuestionCatalogueQuery,
    success: WrittenQuestionCatalogueResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const GetWrittenQuestionEndpoint = HttpApiEndpoint.get(
  'GetWrittenQuestion',
  '/admin/written-questions/:questionId',
  {
    params: WrittenQuestionParams,
    success: WrittenQuestionDetails,
    error: [...catalogueReadErrors, CatalogueQuestionNotFound],
  },
).middleware(AccountReadLimit)

export const ListWrittenRevisionsEndpoint = HttpApiEndpoint.get(
  'ListWrittenRevisions',
  '/admin/written-questions/:questionId/revisions',
  {
    params: WrittenQuestionParams,
    query: OffsetPagination,
    success: WrittenRevisionsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const GetWrittenRevisionEndpoint = HttpApiEndpoint.get(
  'GetWrittenRevision',
  '/admin/written-questions/:questionId/revisions/:revisionId',
  {
    params: WrittenDraftParams,
    success: WrittenRevision,
    error: [...catalogueReadErrors, CatalogueQuestionNotFound],
  },
).middleware(AccountReadLimit)

export const ListWrittenPathChangesEndpoint = HttpApiEndpoint.get(
  'ListWrittenPathChanges',
  '/admin/written-questions/:questionId/path-changes',
  {
    params: WrittenQuestionParams,
    query: OffsetPagination,
    success: WrittenPathChangesResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListWrittenWorkItemsEndpoint = HttpApiEndpoint.get(
  'ListWrittenWorkItems',
  '/admin/written-questions/:questionId/work-items',
  {
    params: WrittenQuestionParams,
    query: OffsetPagination,
    success: QuestionWorkItemsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const WrittenCatalogueApi = HttpApiGroup.make('WrittenCatalogue')
  .add(ListWrittenQuestionsEndpoint)
  .add(GetWrittenQuestionEndpoint)
  .add(ListWrittenRevisionsEndpoint)
  .add(GetWrittenRevisionEndpoint)
  .add(ListWrittenPathChangesEndpoint)
  .add(ListWrittenWorkItemsEndpoint)
  .middleware(Authentication)

export const CreateWrittenQuestionEndpoint = HttpApiEndpoint.post(
  'CreateWrittenQuestion',
  '/admin/written-questions',
  {
    payload: CreateWrittenQuestionPayload,
    success: WrittenDraftRef,
    error: [
      ...staffOperationErrors,
      WorkConflict,
      QuestionDocumentNotFound,
      QuestionPathUnavailable,
      QuestionImageUnknown,
      QuestionReferenceDocumentUnknown,
    ],
  },
).middleware(AccountWriteLimit)

export const OpenWrittenDraftEndpoint = HttpApiEndpoint.post(
  'OpenWrittenDraft',
  '/admin/written-questions/:questionId/draft',
  {
    params: WrittenQuestionParams,
    query: OpenDraftQuery,
    success: WrittenDraftRef,
    error: [...staffOperationErrors, WorkConflict, WrittenQuestionNotFound],
  },
).middleware(AccountWriteLimit)

export const SaveWrittenDraftEndpoint = HttpApiEndpoint.put(
  'SaveWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId',
  {
    params: WrittenDraftParams,
    payload: SaveWrittenDraftPayload,
    success: WrittenDraftRef,
    error: [
      QuestionPathUnavailable,
      ...staffOperationErrors,
      WrittenQuestionNotFound,
      WrittenDraftConflict,
      QuestionImageUnknown,
      QuestionReferenceDocumentUnknown,
    ],
  },
).middleware(AccountWriteLimit)

export const VerifyWrittenDraftEndpoint = HttpApiEndpoint.put(
  'VerifyWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId/verification',
  {
    params: WrittenDraftParams,
    payload: VerifyDraftPayload,
    error: [
      ...staffOperationErrors,
      CompatibilityCheckRequired,
      WrittenQuestionNotFound,
      WrittenDraftConflict,
      WrittenDraftVerificationMismatch,
      WrittenDraftNeedsReview,
      QuestionReferenceUnavailable,
      QuestionReferenceUnlocated,
    ],
  },
).middleware(AccountWriteLimit)

export const ReleaseWrittenDraftEndpoint = HttpApiEndpoint.post(
  'ReleaseWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId/release',
  {
    params: WrittenDraftParams,
    payload: ReleaseDraftPayload,
    error: [...staffOperationErrors, WrittenQuestionNotFound, WrittenDraftConflict],
  },
).middleware(AccountWriteLimit)

export const PublishWrittenDraftEndpoint = HttpApiEndpoint.post(
  'PublishWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId/publication',
  {
    params: WrittenDraftParams,
    payload: PublishDraftPayload,
    success: PublishDraftResponse,
    error: [
      ...staffOperationErrors,
      WrittenQuestionNotFound,
      WrittenDraftConflict,
      WrittenDraftNotVerified,
      DraftVerificationOutdated,
      WrittenDraftContentInvalid,
      ChangeKindMismatch,
    ],
  },
).middleware(AccountWriteLimit)

export const WithdrawWrittenRevisionEndpoint = HttpApiEndpoint.post(
  'WithdrawWrittenRevision',
  '/admin/written-questions/:questionId/revisions/:revisionId/withdrawal',
  {
    params: WrittenDraftParams,
    payload: WithdrawRevisionPayload,
    error: [...staffOperationErrors, WrittenQuestionNotFound, WrittenRevisionNotWithdrawable],
  },
).middleware(AccountWriteLimit)

export const DiscardWrittenDraftEndpoint = HttpApiEndpoint.delete(
  'DiscardWrittenDraft',
  '/admin/written-questions/:questionId/drafts/:revisionId',
  {
    params: WrittenDraftParams,
    query: DiscardDraftQuery,
    success: DiscardedDraft,
    error: [...staffOperationErrors, WrittenQuestionNotFound, WrittenDraftConflict],
  },
).middleware(AccountWriteLimit)

export const SetWrittenQuestionPathsEndpoint = HttpApiEndpoint.put(
  'SetWrittenQuestionPaths',
  '/admin/written-questions/:questionId/paths',
  {
    params: WrittenQuestionParams,
    payload: SetQuestionPathsPayload,
    error: [...staffOperationErrors, WrittenQuestionNotFound, QuestionPathUnavailable],
  },
).middleware(AccountWriteLimit)

export const WrittenDraftsApi = HttpApiGroup.make('WrittenDrafts')
  .add(CreateWrittenQuestionEndpoint)
  .add(OpenWrittenDraftEndpoint)
  .add(PublishWrittenDraftEndpoint)
  .add(DiscardWrittenDraftEndpoint)
  .middleware(Authentication)

export const WrittenQuestionEditingApi = HttpApiGroup.make('WrittenQuestionEditing')
  .add(SaveWrittenDraftEndpoint)
  .add(VerifyWrittenDraftEndpoint)
  .add(ReleaseWrittenDraftEndpoint)
  .add(WithdrawWrittenRevisionEndpoint)
  .add(SetWrittenQuestionPathsEndpoint)
  .middleware(Authentication)
