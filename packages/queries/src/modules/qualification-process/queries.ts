import {
  getProcessGuide,
  type GetProcessGuideRequest,
} from '@inzpro/api-client/modules/qualification-process'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { qualificationProcessKeys } from './keys.js'

export const processGuideQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetProcessGuideRequest,
) =>
  effectQueryOptions(
    qualificationProcessKeys.getProcessGuide(userId, req),
    getProcessGuide(req),
    httpClient,
  )
