import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import { OralCategoryAssignmentInvalid } from '~api-contracts/modules/oral-categories/errors.js'
import {
  CategoryReviewParams,
  CategoryReviewPayload,
} from '~api-contracts/modules/oral-categories/requests.js'
import {
  CategoryReview,
  CategoryMappings,
} from '~api-contracts/modules/oral-categories/responses.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import {
  BatchQuery,
  CandidateQuery,
  CandidateParams,
  CandidateDecision,
  ManualCandidate,
} from './requests/queue.js'
import {
  CandidateHistoryPage,
  BatchesPage,
  CandidatesPage,
  CandidateDetail,
  CandidateReceipt,
} from './responses.js'

export const ListCandidateBatchesEndpoint = HttpApiEndpoint.get(
  'ListCandidateBatches',
  '/batches',
  { query: BatchQuery, success: BatchesPage, error: staffOperationErrors },
).middleware(AccountReadLimit)

export const ListCandidatesEndpoint = HttpApiEndpoint.get('ListCandidates', '/', {
  query: CandidateQuery,
  success: CandidatesPage,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const GetCandidateEndpoint = HttpApiEndpoint.get('GetCandidate', '/:id', {
  params: CandidateParams,
  success: CandidateDetail,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const ListCandidateHistoryEndpoint = HttpApiEndpoint.get(
  'ListCandidateHistory',
  '/:id/history',
  {
    params: CandidateParams,
    query: OffsetPagination,
    success: CandidateHistoryPage,
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const AddCandidateEndpoint = HttpApiEndpoint.post('AddCandidate', '/', {
  payload: ManualCandidate,
  success: CandidateReceipt,
  error: staffOperationErrors,
}).middleware(AccountWriteLimit)

export const DecideCandidateEndpoint = HttpApiEndpoint.post('DecideCandidate', '/:id', {
  params: CandidateParams,
  payload: CandidateDecision,
  success: Schema.Boolean,
  error: staffOperationErrors,
}).middleware(AccountWriteLimit)

export const GetCategoryReviewEndpoint = HttpApiEndpoint.get(
  'GetCategoryReview',
  '/category-review/:id',
  {
    params: CategoryReviewParams,
    success: Schema.NullOr(CategoryReview),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const ApproveCategoryReviewEndpoint = HttpApiEndpoint.post(
  'ApproveCategoryReview',
  '/category-review/:id',
  {
    params: CategoryReviewParams,
    payload: CategoryReviewPayload,
    success: CategoryMappings,
    error: [...staffOperationErrors, OralCategoryAssignmentInvalid],
  },
).middleware(AccountWriteLimit)

export const CandidatesApi = HttpApiGroup.make('Candidates')
  .add(GetCategoryReviewEndpoint)
  .add(ApproveCategoryReviewEndpoint)
  .add(ListCandidateBatchesEndpoint)
  .add(ListCandidatesEndpoint)
  .add(GetCandidateEndpoint)
  .add(ListCandidateHistoryEndpoint)
  .add(AddCandidateEndpoint)
  .add(DecideCandidateEndpoint)
  .middleware(Authentication)
  .prefix('/admin/candidates')
