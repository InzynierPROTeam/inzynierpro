import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { catalogueReadErrors } from '~api-contracts/modules/content-catalogue/api.js'
import { CatalogueQuestionNotFound } from '~api-contracts/modules/content-catalogue/errors.js'
import { QuestionWorkItemsResponse } from '~api-contracts/modules/content-catalogue/responses.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import {
  ChangeKindMismatch,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
} from '~api-contracts/modules/learning-content/errors.js'
import { OpenDraftQuery } from '~api-contracts/modules/learning-content/requests.js'
import {
  DiscardDraftQuery,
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
)

export const GetOralQuestionEndpoint = HttpApiEndpoint.get(
  'GetOralQuestion',
  '/admin/oral-questions/:questionId',
  {
    params: OralQuestionParams,
    success: OralQuestionDetails,
    error: [...catalogueReadErrors, CatalogueQuestionNotFound],
  },
)

export const ListOralRevisionsEndpoint = HttpApiEndpoint.get(
  'ListOralRevisions',
  '/admin/oral-questions/:questionId/revisions',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: OralRevisionsResponse,
    error: catalogueReadErrors,
  },
)

export const GetOralRevisionEndpoint = HttpApiEndpoint.get(
  'GetOralRevision',
  '/admin/oral-questions/:questionId/revisions/:revisionId',
  {
    params: OralDraftParams,
    success: OralRevision,
    error: [...catalogueReadErrors, CatalogueQuestionNotFound],
  },
)

export const ListOralStructureChangesEndpoint = HttpApiEndpoint.get(
  'ListOralStructureChanges',
  '/admin/oral-questions/:questionId/structure-changes',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: OralStructureChangesResponse,
    error: catalogueReadErrors,
  },
)

export const ListOralWorkItemsEndpoint = HttpApiEndpoint.get(
  'ListOralWorkItems',
  '/admin/oral-questions/:questionId/work-items',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: QuestionWorkItemsResponse,
    error: catalogueReadErrors,
  },
)

export const ListOralRegionalLinksEndpoint = HttpApiEndpoint.get(
  'ListOralRegionalLinks',
  '/admin/oral-questions/:questionId/regional-links',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: OralRegionalLinksResponse,
    error: catalogueReadErrors,
  },
)

export const ListOralCategoriesEndpoint = HttpApiEndpoint.get(
  'ListOralCategories',
  '/admin/content/oral-categories',
  {
    query: OralCategoriesQuery,
    success: OralCategoriesResponse,
    error: catalogueReadErrors,
  },
)

export const ListOralChambersEndpoint = HttpApiEndpoint.get(
  'ListOralChambers',
  '/admin/content/oral-chambers',
  {
    query: OralChambersQuery,
    success: OralChambersResponse,
    error: catalogueReadErrors,
  },
)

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
)

export const OpenOralDraftEndpoint = HttpApiEndpoint.post(
  'OpenOralDraft',
  '/admin/oral-questions/:questionId/draft',
  {
    params: OralQuestionParams,
    query: OpenDraftQuery,
    success: OralDraftRef,
    error: [...staffOperationErrors, WorkConflict, OralQuestionNotFound],
  },
)

export const SaveOralDraftEndpoint = HttpApiEndpoint.put(
  'SaveOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId',
  {
    params: OralDraftParams,
    payload: SaveOralDraftPayload,
    success: OralDraftRef,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      OralDraftConflict,
      QuestionImageUnknown,
      QuestionReferenceDocumentUnknown,
    ],
  },
)

export const VerifyOralDraftEndpoint = HttpApiEndpoint.put(
  'VerifyOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId/verification',
  {
    params: OralDraftParams,
    payload: VerifyDraftPayload,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      OralDraftConflict,
      OralDraftVerificationMismatch,
      QuestionReferenceUnavailable,
      QuestionReferenceUnlocated,
    ],
  },
)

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
      OralDraftContentInvalid,
      ChangeKindMismatch,
    ],
  },
)

export const WithdrawOralRevisionEndpoint = HttpApiEndpoint.post(
  'WithdrawOralRevision',
  '/admin/oral-questions/:questionId/revisions/:revisionId/withdrawal',
  {
    params: OralDraftParams,
    payload: WithdrawRevisionPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralRevisionNotWithdrawable],
  },
)

export const DiscardOralDraftEndpoint = HttpApiEndpoint.delete(
  'DiscardOralDraft',
  '/admin/oral-questions/:questionId/drafts/:revisionId',
  {
    params: OralDraftParams,
    query: DiscardDraftQuery,
    success: DiscardedDraft,
    error: [...staffOperationErrors, OralQuestionNotFound, OralDraftConflict],
  },
)

export const SetOralQuestionPathsEndpoint = HttpApiEndpoint.put(
  'SetOralQuestionPaths',
  '/admin/oral-questions/:questionId/paths',
  {
    params: OralQuestionParams,
    payload: SetQuestionPathsPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, QuestionPathUnavailable],
  },
)

export const ReorderOralQuestionEndpoint = HttpApiEndpoint.put(
  'ReorderOralQuestion',
  '/admin/oral-questions/:questionId/order',
  {
    params: OralQuestionParams,
    payload: ReorderOralQuestionPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralStructureInvalid],
  },
)

export const AddOralRegionalLinkEndpoint = HttpApiEndpoint.post(
  'AddOralRegionalLink',
  '/admin/oral-questions/:questionId/regional-links',
  {
    params: OralQuestionParams,
    payload: AddOralRegionalLinkPayload,
    error: [...staffOperationErrors, OralQuestionNotFound, OralStructureInvalid],
  },
)

export const RemoveOralRegionalLinkEndpoint = HttpApiEndpoint.delete(
  'RemoveOralRegionalLink',
  '/admin/oral-questions/:questionId/regional-links/:linkId',
  {
    params: OralRegionalLinkParams,
    error: [...staffOperationErrors, OralQuestionNotFound],
  },
)

export const OralDraftsApi = HttpApiGroup.make('OralDrafts')
  .add(CreateOralQuestionEndpoint)
  .add(OpenOralDraftEndpoint)
  .add(SaveOralDraftEndpoint)
  .add(VerifyOralDraftEndpoint)
  .add(PublishOralDraftEndpoint)
  .add(WithdrawOralRevisionEndpoint)
  .add(DiscardOralDraftEndpoint)
  .add(SetOralQuestionPathsEndpoint)
  .add(ReorderOralQuestionEndpoint)
  .add(AddOralRegionalLinkEndpoint)
  .add(RemoveOralRegionalLinkEndpoint)
  .middleware(Authentication)
