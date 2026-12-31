import type {
  GetEditorialQueuesRequest,
  ListImageRequestsRequest,
  GetContentProposalRequest,
} from '@inzpro/api-client/modules/content-proposals'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const contentProposalsKeys = {
  all: ['content-proposals'] as const,
  account: (userId: UserId) => [...contentProposalsKeys.all, userId] as const,
  queues: (userId: UserId, req: GetEditorialQueuesRequest) =>
    [...contentProposalsKeys.account(userId), 'queues', req] as const,

  images: (userId: UserId, req: ListImageRequestsRequest) =>
    [...contentProposalsKeys.account(userId), 'images', req] as const,
  proposal: (userId: UserId, req: GetContentProposalRequest) =>
    [...contentProposalsKeys.account(userId), 'proposal', req] as const,
}
