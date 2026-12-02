import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { PathParams } from '~api-contracts/modules/preparation/requests.js'
import { InternalServerError, RateLimitExceeded } from '~api-contracts/utils/api-error.js'

import { ProcessGuideResponse } from './responses.js'

export const GetProcessGuideEndpoint = HttpApiEndpoint.get(
  'GetProcessGuide',
  '/paths/:qualificationPathId/guide',
  {
    params: PathParams,
    success: ProcessGuideResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const QualificationProcessApi = HttpApiGroup.make('QualificationProcess')
  .add(GetProcessGuideEndpoint)
  .middleware(Authentication)
  .prefix('/qualification-process')
