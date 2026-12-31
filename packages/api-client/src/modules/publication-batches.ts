import type {
  ListPublicationBatchesEndpoint,
  PublishBatchEndpoint,
} from '@inzpro/api-contracts/modules/publication-batches/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listPublicationBatches = (req: ListPublicationBatchesRequest) =>
  apiAction(api => api.PublicationBatches.ListPublicationBatches(req))

export type ListPublicationBatchesRequest = InferEndpointRequest<
  typeof ListPublicationBatchesEndpoint
>

export type ListPublicationBatchesRes = Effect.Success<ReturnType<typeof listPublicationBatches>>

export type ListPublicationBatchesError = Effect.Error<ReturnType<typeof listPublicationBatches>>

export const publishBatch = (req: PublishBatchRequest) =>
  apiAction(api => api.PublicationBatches.PublishBatch(req))

export type PublishBatchRequest = InferEndpointRequest<typeof PublishBatchEndpoint>

export type PublishBatchRes = Effect.Success<ReturnType<typeof publishBatch>>

export type PublishBatchError = Effect.Error<ReturnType<typeof publishBatch>>
