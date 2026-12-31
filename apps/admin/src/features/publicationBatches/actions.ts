import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  publishBatch,
  type PublishBatchRequest,
} from '@inzpro/api-client/modules/publication-batches'
import { apiHttpClient } from '~admin/lib/api-client'

export const publishSelection = (request: PublishBatchRequest) =>
  runApi(publishBatch(request), apiHttpClient)
