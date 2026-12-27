import * as process from '@inzpro/api-client/modules/admin-process'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminProcessKeys } from './keys.js'

export const getChamberProcessQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: process.GetChamberProcessRequest,
) =>
  effectQueryOptions(
    adminProcessKeys.getChamberProcess(userId, req),
    process.getChamberProcess(req),
    client,
  )
