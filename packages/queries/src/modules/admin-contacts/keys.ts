import type * as Actions from '@inzpro/api-client/modules/admin-contacts'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminContactsKeys = {
  all: ['admin-contacts'] as const,
  account: (userId: UserId) => [...adminContactsKeys.all, 'account', userId] as const,

  getChamberContacts: (userId: UserId, req: Actions.GetChamberContactsRequest) =>
    [...adminContactsKeys.account(userId), 'getChamberContacts', req] as const,
}
