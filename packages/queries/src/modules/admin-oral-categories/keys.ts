import type * as Actions from '@inzpro/api-client/modules/admin-oral-categories'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminOralCategoriesKeys = {
  all: ['admin-oral-categories'] as const,
  account: (userId: UserId) => [...adminOralCategoriesKeys.all, 'account', userId] as const,

  getManagedOralCategories: (userId: UserId, req: Actions.GetManagedOralCategoriesRequest) =>
    [...adminOralCategoriesKeys.account(userId), 'getManagedOralCategories', req] as const,
}
