import type { ListPublicationBatchesRequest } from '@inzpro/api-client/modules/publication-batches'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const publicationBatchKeys = {
  all: ['publication-batches'] as const,
  account: (userId: UserId) => [...publicationBatchKeys.all, userId] as const,
  list: (userId: UserId, req: ListPublicationBatchesRequest) =>
    [...publicationBatchKeys.account(userId), 'list', req] as const,
}
