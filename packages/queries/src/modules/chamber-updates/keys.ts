import type { GetChamberUpdateProposalRequest } from '@inzpro/api-client/modules/chamber-updates'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const chamberUpdatesKeys = {
  all: ['chamber-updates'] as const,
  account: (userId: UserId) => [...chamberUpdatesKeys.all, userId] as const,
  proposal: (userId: UserId, req: GetChamberUpdateProposalRequest) =>
    [...chamberUpdatesKeys.account(userId), 'proposal', req] as const,
}
