import type * as Actions from '@inzpro/api-client/modules/admin-process'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminProcessKeys = {
  all: ['admin-process'] as const,
  account: (userId: UserId) => [...adminProcessKeys.all, 'account', userId] as const,

  getChamberProcess: (userId: UserId, req: Actions.GetChamberProcessRequest) =>
    [...adminProcessKeys.account(userId), 'getChamberProcess', req] as const,
}
