import * as pathCatalogue from '@inzpro/api-client/modules/admin-path-catalogue'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminPathCatalogueKeys } from './keys.js'

export const getPathCatalogueQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: pathCatalogue.GetPathCatalogueRequest = {},
) =>
  effectQueryOptions(
    adminPathCatalogueKeys.getPathCatalogue(userId, req),
    pathCatalogue.getPathCatalogue(req),
    client,
  )
