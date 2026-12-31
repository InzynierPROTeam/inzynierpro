import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import { ImageDecisionRefused, CompatibilityFlagNotFound } from './errors.js'
import {
  EditorialFilters,
  ContentProposalParams,
  ImageRequestParams,
  ImageDecision,
} from './requests.js'
import { EditorialQueues, ContentProposal, ImageRequest } from './responses.js'

export const GetContentProposalEndpoint = HttpApiEndpoint.get(
  'GetContentProposal',
  '/:revisionId',
  {
    params: ContentProposalParams,
    success: Schema.NullOr(ContentProposal),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const ClearCompatibilityFlagEndpoint = HttpApiEndpoint.post(
  'ClearCompatibilityFlag',
  '/:revisionId/compatibility',
  {
    params: ContentProposalParams,
    error: [...staffOperationErrors, CompatibilityFlagNotFound],
  },
).middleware(AccountWriteLimit)

export const GetEditorialQueuesEndpoint = HttpApiEndpoint.post('GetEditorialQueues', '/queues', {
  payload: EditorialFilters,
  success: EditorialQueues,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const ListImageRequestsEndpoint = HttpApiEndpoint.get(
  'ListImageRequests',
  '/images/:status',
  {
    params: ImageRequestParams,
    success: Schema.Array(ImageRequest),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const DecideImageRequestEndpoint = HttpApiEndpoint.post(
  'DecideImageRequest',
  '/images/decision',
  {
    payload: ImageDecision,
    success: ImageRequest,
    error: [...staffOperationErrors, ImageDecisionRefused],
  },
).middleware(AccountWriteLimit)

export const ContentProposalsApi = HttpApiGroup.make('ContentProposals')
  .add(GetEditorialQueuesEndpoint, ListImageRequestsEndpoint, DecideImageRequestEndpoint)
  .add(GetContentProposalEndpoint)
  .add(ClearCompatibilityFlagEndpoint)
  .middleware(Authentication)
  .prefix('/admin/content-proposals')
