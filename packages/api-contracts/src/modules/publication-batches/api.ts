import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import { OffsetPaginatedResponse, OffsetPagination } from '~api-contracts/utils/pagination.js'

import { PublicationBatchConflict } from './errors.js'
import { PublishBatchPayload } from './requests.js'
import { PublicationBatch } from './responses.js'

export const ListPublicationBatchesEndpoint = HttpApiEndpoint.get(
  'ListPublicationBatches',
  '/admin/publication-batches',
  {
    query: OffsetPagination,
    success: OffsetPaginatedResponse(PublicationBatch),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const PublishBatchEndpoint = HttpApiEndpoint.post(
  'PublishBatch',
  '/admin/publication-batches',
  {
    payload: PublishBatchPayload,
    error: [...staffOperationErrors, PublicationBatchConflict],
  },
).middleware(AccountWriteLimit)

export const PublicationBatchesApi = HttpApiGroup.make('PublicationBatches')
  .add(ListPublicationBatchesEndpoint)
  .add(PublishBatchEndpoint)
  .middleware(Authentication)
