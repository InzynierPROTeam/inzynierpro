import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { catalogueReadErrors } from '~api-contracts/modules/content-catalogue/api.js'
import { CompatibilityCheckRequired } from '~api-contracts/modules/content-proposals/errors.js'
import {
  KnowledgeCheckBasisUnavailable,
  KnowledgeCheckContentInvalid,
  KnowledgeCheckDraftConflict,
  KnowledgeCheckNotFound,
  KnowledgeCheckNotReapprovable,
  KnowledgeCheckNotWithdrawable,
} from '~api-contracts/modules/knowledge-check-content/errors.js'
import {
  KnowledgeCheckCatalogueQuery,
  KnowledgeCheckContent,
  KnowledgeCheckParams,
  KnowledgeCheckRevisionParams,
  PublishKnowledgeCheckDraftPayload,
  ReapproveKnowledgeCheckPayload,
  SaveKnowledgeCheckDraftPayload,
} from '~api-contracts/modules/knowledge-check-content/requests.js'
import {
  DiscardedKnowledgeCheckDraft,
  KnowledgeCheckCatalogueResponse,
  KnowledgeCheckDraftRef,
  KnowledgeCheckRevisionsResponse,
  KnowledgeChecksResponse,
} from '~api-contracts/modules/knowledge-check-content/responses.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import { QuestionImageUnknown } from '~api-contracts/modules/learning-content/errors.js'
import {
  DiscardDraftQuery,
  WithdrawRevisionPayload,
} from '~api-contracts/modules/learning-content/requests.js'
import { OralQuestionNotFound } from '~api-contracts/modules/oral-content/errors.js'
import { OralQuestionParams } from '~api-contracts/modules/oral-content/requests.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

export const ListKnowledgeChecksEndpoint = HttpApiEndpoint.get(
  'ListKnowledgeChecks',
  '/admin/knowledge-checks',
  {
    query: KnowledgeCheckCatalogueQuery,
    success: KnowledgeCheckCatalogueResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListOralKnowledgeChecksEndpoint = HttpApiEndpoint.get(
  'ListOralKnowledgeChecks',
  '/admin/oral-questions/:questionId/knowledge-checks',
  {
    params: OralQuestionParams,
    query: OffsetPagination,
    success: KnowledgeChecksResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const ListKnowledgeCheckRevisionsEndpoint = HttpApiEndpoint.get(
  'ListKnowledgeCheckRevisions',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/revisions',
  {
    params: KnowledgeCheckParams,
    query: OffsetPagination,
    success: KnowledgeCheckRevisionsResponse,
    error: catalogueReadErrors,
  },
).middleware(AccountReadLimit)

export const KnowledgeCheckCatalogueApi = HttpApiGroup.make('KnowledgeCheckCatalogue')
  .add(ListOralKnowledgeChecksEndpoint)
  .add(ListKnowledgeCheckRevisionsEndpoint)
  .add(ListKnowledgeChecksEndpoint)
  .middleware(Authentication)

export const CreateKnowledgeCheckEndpoint = HttpApiEndpoint.post(
  'CreateKnowledgeCheck',
  '/admin/oral-questions/:questionId/knowledge-checks',
  {
    params: OralQuestionParams,
    payload: KnowledgeCheckContent,
    success: KnowledgeCheckDraftRef,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      KnowledgeCheckBasisUnavailable,
      QuestionImageUnknown,
    ],
  },
).middleware(AccountWriteLimit)

export const OpenKnowledgeCheckDraftEndpoint = HttpApiEndpoint.post(
  'OpenKnowledgeCheckDraft',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/draft',
  {
    params: KnowledgeCheckParams,
    success: KnowledgeCheckDraftRef,
    error: [...staffOperationErrors, OralQuestionNotFound, KnowledgeCheckNotFound],
  },
).middleware(AccountWriteLimit)

export const SaveKnowledgeCheckDraftEndpoint = HttpApiEndpoint.put(
  'SaveKnowledgeCheckDraft',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/drafts/:revisionId',
  {
    params: KnowledgeCheckRevisionParams,
    payload: SaveKnowledgeCheckDraftPayload,
    success: KnowledgeCheckDraftRef,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      KnowledgeCheckNotFound,
      KnowledgeCheckDraftConflict,
      QuestionImageUnknown,
    ],
  },
).middleware(AccountWriteLimit)

export const PublishKnowledgeCheckDraftEndpoint = HttpApiEndpoint.post(
  'PublishKnowledgeCheckDraft',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/drafts/:revisionId/publication',
  {
    params: KnowledgeCheckRevisionParams,
    payload: PublishKnowledgeCheckDraftPayload,
    error: [
      ...staffOperationErrors,
      CompatibilityCheckRequired,
      OralQuestionNotFound,
      KnowledgeCheckNotFound,
      KnowledgeCheckDraftConflict,
      KnowledgeCheckBasisUnavailable,
      KnowledgeCheckContentInvalid,
    ],
  },
).middleware(AccountWriteLimit)

export const ReapproveKnowledgeCheckEndpoint = HttpApiEndpoint.post(
  'ReapproveKnowledgeCheck',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/revisions/:revisionId/reapproval',
  {
    params: KnowledgeCheckRevisionParams,
    payload: ReapproveKnowledgeCheckPayload,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      KnowledgeCheckNotFound,
      KnowledgeCheckBasisUnavailable,
      KnowledgeCheckNotReapprovable,
    ],
  },
).middleware(AccountWriteLimit)

export const WithdrawKnowledgeCheckRevisionEndpoint = HttpApiEndpoint.post(
  'WithdrawKnowledgeCheckRevision',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/revisions/:revisionId/withdrawal',
  {
    params: KnowledgeCheckRevisionParams,
    payload: WithdrawRevisionPayload,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      KnowledgeCheckNotFound,
      KnowledgeCheckNotWithdrawable,
    ],
  },
).middleware(AccountWriteLimit)

export const DiscardKnowledgeCheckDraftEndpoint = HttpApiEndpoint.delete(
  'DiscardKnowledgeCheckDraft',
  '/admin/oral-questions/:questionId/knowledge-checks/:checkId/drafts/:revisionId',
  {
    params: KnowledgeCheckRevisionParams,
    query: DiscardDraftQuery,
    success: DiscardedKnowledgeCheckDraft,
    error: [
      ...staffOperationErrors,
      OralQuestionNotFound,
      KnowledgeCheckNotFound,
      KnowledgeCheckDraftConflict,
    ],
  },
).middleware(AccountWriteLimit)

export const KnowledgeCheckDraftsApi = HttpApiGroup.make('KnowledgeCheckDrafts')
  .add(CreateKnowledgeCheckEndpoint)
  .add(OpenKnowledgeCheckDraftEndpoint)
  .add(SaveKnowledgeCheckDraftEndpoint)
  .add(PublishKnowledgeCheckDraftEndpoint)
  .add(ReapproveKnowledgeCheckEndpoint)
  .add(WithdrawKnowledgeCheckRevisionEndpoint)
  .add(DiscardKnowledgeCheckDraftEndpoint)
  .middleware(Authentication)
