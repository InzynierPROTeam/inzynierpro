import type * as Actions from '@inzpro/api-client/modules/admin-chambers'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminChambersKeys = {
  all: ['admin-chambers'] as const,
  account: (userId: UserId) => [...adminChambersKeys.all, 'account', userId] as const,

  getManagedChambers: (userId: UserId, req: Actions.GetManagedChambersRequest) =>
    [...adminChambersKeys.account(userId), 'getManagedChambers', req] as const,
}
