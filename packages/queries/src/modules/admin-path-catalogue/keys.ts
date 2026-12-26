import type * as Actions from '@inzpro/api-client/modules/admin-path-catalogue'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminPathCatalogueKeys = {
  all: ['admin-path-catalogue'] as const,
  account: (userId: UserId) => [...adminPathCatalogueKeys.all, 'account', userId] as const,

  getPathCatalogue: (userId: UserId, req: Actions.GetPathCatalogueRequest) =>
    [...adminPathCatalogueKeys.account(userId), 'getPathCatalogue', req] as const,
}
