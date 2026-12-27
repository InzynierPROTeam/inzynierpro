import * as chambers from '@inzpro/api-client/modules/admin-chambers'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminChambersKeys } from './keys.js'

export const getManagedChambersQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: chambers.GetManagedChambersRequest = {},
) =>
  effectQueryOptions(
    adminChambersKeys.getManagedChambers(userId, req),
    chambers.getManagedChambers(req),
    client,
  )
