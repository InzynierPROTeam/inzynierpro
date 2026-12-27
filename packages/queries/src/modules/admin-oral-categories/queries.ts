import * as oralCategories from '@inzpro/api-client/modules/admin-oral-categories'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminOralCategoriesKeys } from './keys.js'

export const getManagedOralCategoriesQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: oralCategories.GetManagedOralCategoriesRequest = {},
) =>
  effectQueryOptions(
    adminOralCategoriesKeys.getManagedOralCategories(userId, req),
    oralCategories.getManagedOralCategories(req),
    client,
  )
