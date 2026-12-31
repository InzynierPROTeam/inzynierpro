import {
  listPublicationBatches,
  type ListPublicationBatchesRequest,
} from '@inzpro/api-client/modules/publication-batches'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { publicationBatchKeys } from './keys.js'

export const publicationBatchesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListPublicationBatchesRequest,
) =>
  effectQueryOptions(
    publicationBatchKeys.list(userId, req),
    listPublicationBatches(req),
    httpClient,
  )
