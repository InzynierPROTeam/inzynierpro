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
import {
  OralCategoryNotFound,
  OralDraftConflict,
  OralDraftContentInvalid,
  OralDraftNotVerified,
  OralDraftVerificationMismatch,
  OralDraftNeedsReview,
  OralQuestionNotFound,
  OralRevisionNotWithdrawable,
  OralStructureInvalid,
} from '~api-contracts/modules/oral-content/errors.js'
import {
  AddOralRegionalLinkPayload,
  CreateOralQuestionPayload,
  OralCategoriesQuery,
  OralChambersQuery,
  OralDraftParams,
  OralQuestionCatalogueQuery,
  OralQuestionParams,
  OralRegionalLinkParams,
  ReorderOralQuestionPayload,
  SaveOralDraftPayload,
} from '~api-contracts/modules/oral-content/requests.js'
import {
  OralCategoriesResponse,
  OralChambersResponse,
  OralDraftRef,
  OralQuestionCatalogueResponse,
  OralQuestionDetails,
  OralRegionalLinksResponse,
  OralRevision,
  OralRevisionsResponse,
  OralStructureChangesResponse,
} from '~api-contracts/modules/oral-content/responses.js'
import { WorkConflict } from '~api-contracts/modules/work-items/errors.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

export const ListOralQuestionsEndpoint = HttpApiEndpoint.get(
  'ListOralQuestions',
  '/admin/oral-questions',
  {
    query: OralQuestionCatalogueQuery,
    success: OralQuestionCatalogueResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const GetOralQuestionEndpoint = HttpApiEndpoint.get(
  'GetOralQuestion',
  '/admin/oral-questions/:questionId',
  {
    params: OralQuestionParams,
    success: OralQuestionDetails,
    error: [...catalogueReadErrors, CatalogueQuestionNotFound],
  },
).middleware(AccountReadLimit)

export const ListOralRevisionsEndpoint = HttpApiEndpoint.get(
  'ListOralRevisions',
  '/admin/oral-questions/:questionId/revisions',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: OralRevisionsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const GetOralRevisionEndpoint = HttpApiEndpoint.get(
  'GetOralRevision',
  '/admin/oral-questions/:questionId/revisions/:revisionId',
  {
    params: OralDraftParams,
    success: OralRevision,
    error: [...catalogueReadErrors, CatalogueQuestionNotFound],
  },
).middleware(AccountReadLimit)

export const ListOralStructureChangesEndpoint = HttpApiEndpoint.get(
  'ListOralStructureChanges',
  '/admin/oral-questions/:questionId/structure-changes',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: OralStructureChangesResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListOralWorkItemsEndpoint = HttpApiEndpoint.get(
  'ListOralWorkItems',
  '/admin/oral-questions/:questionId/work-items',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: QuestionWorkItemsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListOralRegionalLinksEndpoint = HttpApiEndpoint.get(
  'ListOralRegionalLinks',
  '/admin/oral-questions/:questionId/regional-links',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: OralRegionalLinksResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListOralCategoriesEndpoint = HttpApiEndpoint.get(
  'ListOralCategories',
  '/admin/content/oral-categories',
  {
    query: OralCategoriesQuery,
    success: OralCategoriesResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListOralChambersEndpoint = HttpApiEndpoint.get(
  'ListOralChambers',
  '/admin/content/oral-chambers',
  {
    query: OralChambersQuery,
    success: OralChambersResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const OralCatalogueApi = HttpApiGroup.make('OralCatalogue')
  .add(ListOralQuestionsEndpoint)
  .add(GetOralQuestionEndpoint)
  .add(ListOralRevisionsEndpoint)
  .add(GetOralRevisionEndpoint)
  .add(ListOralStructureChangesEndpoint)
  .add(ListOralWorkItemsEndpoint)
  .add(ListOralRegionalLinksEndpoint)
  .add(ListOralCategoriesEndpoint)
  .add(ListOralChambersEndpoint)
  .middleware(Authentication)

export const CreateOralQuestionEndpoint = HttpApiEndpoint.post(
  'CreateOralQuestion',
  '/admin/oral-questions',
  {
    payload: CreateOralQuestionPayload,
    success: OralDraftRef,
    error: [
      ...staffOperationErrors,
      WorkConflict,
      OralCategoryNotFound,
      QuestionPathUnavailable,
      QuestionImageUnknown,
      QuestionReferenceDocumentUnknown,
    ],
  },
).middleware(AccountWriteLimit)

export const OpenOralDraftEndpoint = HttpApiEndpoint.post(
  'OpenOralDraft',
  '/admin/oral-questions/:questionId/draft',
  {
    params: OralQuestionParams,
    query: OpenDraftQuery,
    success: OralDraftRef,
    error: [...staffOperationErrors, WorkConflict, OralQuestionNotFound],
  },
).middleware(AccountWriteLimit)

export const SaveOralDraftEndpoint = HttpApiEndpoint.put(
  'SaveOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId',
  {
    params: OralDraftParams,
    payload: SaveOralDraftPayload,
    success: OralDraftRef,
    error: [
      QuestionPathUnavailable,
      ...staffOperationErrors,
      OralQuestionNotFound,
      OralDraftConflict,
      QuestionImageUnknown,
      QuestionReferenceDocumentUnknown,
    ],
  },
).middleware(AccountWriteLimit)

export const VerifyOralDraftEndpoint = HttpApiEndpoint.put(
  'VerifyOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId/verification',
  {
    params: OralDraftParams,
    payload: VerifyDraftPayload,
    error: [
      ...staffOperationErrors,
      CompatibilityCheckRequired,
      OralQuestionNotFound,
      OralDraftConflict,
      OralDraftVerificationMismatch,
      OralDraftNeedsReview,
      QuestionReferenceUnavailable,
      QuestionReferenceUnlocated,
    ],
  },
).middleware(AccountWriteLimit)

export const ReleaseOralDraftEndpoint = HttpApiEndpoint.post(
  'ReleaseOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId/release',
  {
    params: OralDraftParams,
    payload: ReleaseDraftPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralDraftConflict],
  },
).middleware(AccountWriteLimit)

export const PublishOralDraftEndpoint = HttpApiEndpoint.post(
  'PublishOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId/publication',
  {
    params: OralDraftParams,
    payload: PublishDraftPayload,
    success: PublishDraftResponse,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      OralDraftConflict,
      OralDraftNotVerified,
      DraftVerificationOutdated,
      OralDraftContentInvalid,
      ChangeKindMismatch,
    ],
  },
).middleware(AccountWriteLimit)

export const WithdrawOralRevisionEndpoint = HttpApiEndpoint.post(
  'WithdrawOralRevision',
  '/admin/oral-questions/:questionId/revisions/:revisionId/withdrawal',
  {
    params: OralDraftParams,
    payload: WithdrawRevisionPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralRevisionNotWithdrawable],
  },
).middleware(AccountWriteLimit)

export const DiscardOralDraftEndpoint = HttpApiEndpoint.delete(
  'DiscardOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId',
  {
    params: OralDraftParams,
    query: DiscardDraftQuery,
    success: DiscardedDraft,
    error: [...staffOperationErrors, OralQuestionNotFound, OralDraftConflict],
  },
).middleware(AccountWriteLimit)

export const SetOralQuestionPathsEndpoint = HttpApiEndpoint.put(
  'SetOralQuestionPaths',
  '/admin/oral-questions/:questionId/paths',
  {
    params: OralQuestionParams,
    payload: SetQuestionPathsPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, QuestionPathUnavailable],
  },
).middleware(AccountWriteLimit)

export const ReorderOralQuestionEndpoint = HttpApiEndpoint.put(
  'ReorderOralQuestion',
  '/admin/oral-questions/:questionId/order',
  {
    params: OralQuestionParams,
    payload: ReorderOralQuestionPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralStructureInvalid],
  },
).middleware(AccountWriteLimit)

export const AddOralRegionalLinkEndpoint = HttpApiEndpoint.post(
  'AddOralRegionalLink',
  '/admin/oral-questions/:questionId/regional-links',
  {
    params: OralQuestionParams,
    payload: AddOralRegionalLinkPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralStructureInvalid],
  },
).middleware(AccountWriteLimit)

export const RemoveOralRegionalLinkEndpoint = HttpApiEndpoint.delete(
  'RemoveOralRegionalLink',
  '/admin/oral-questions/:questionId/regional-links/:linkId',
  {
    params: OralRegionalLinkParams,
    error: [...staffOperationErrors, OralQuestionNotFound],
  },
).middleware(AccountWriteLimit)

export const OralDraftsApi = HttpApiGroup.make('OralDrafts')
  .add(CreateOralQuestionEndpoint)
  .add(OpenOralDraftEndpoint)
  .add(PublishOralDraftEndpoint)
  .add(DiscardOralDraftEndpoint)
  .middleware(Authentication)

export const OralQuestionEditingApi = HttpApiGroup.make('OralQuestionEditing')
  .add(SaveOralDraftEndpoint)
  .add(VerifyOralDraftEndpoint)
  .add(ReleaseOralDraftEndpoint)
  .add(WithdrawOralRevisionEndpoint)
  .add(SetOralQuestionPathsEndpoint)
  .add(ReorderOralQuestionEndpoint)
  .add(AddOralRegionalLinkEndpoint)
  .add(RemoveOralRegionalLinkEndpoint)
  .middleware(Authentication)
