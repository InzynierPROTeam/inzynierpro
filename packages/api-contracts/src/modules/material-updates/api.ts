import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import { MaterialUpdateNotFound } from './errors.js'
import { MaterialUpdateParams } from './requests.js'
import { ChangedOralQuestionsResponse, ChangedWrittenQuestionsResponse } from './responses.js'

export const GetChangedWrittenQuestionsEndpoint = HttpApiEndpoint.get(
  'GetChangedWrittenQuestions',
  '/paths/:qualificationPathId/material-updates/:materialUpdateId/written-questions',
  {
    params: MaterialUpdateParams,
    query: CursorPagination,
    success: ChangedWrittenQuestionsResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      MaterialUpdateNotFound,
    ],
  },
)

export const GetChangedOralQuestionsEndpoint = HttpApiEndpoint.get(
  'GetChangedOralQuestions',
  '/paths/:qualificationPathId/material-updates/:materialUpdateId/oral-questions',
  {
    params: MaterialUpdateParams,
    query: CursorPagination,
    success: ChangedOralQuestionsResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      MaterialUpdateNotFound,
    ],
  },
)

export const MaterialUpdatesApi = HttpApiGroup.make('MaterialUpdates')
  .add(GetChangedWrittenQuestionsEndpoint)
  .add(GetChangedOralQuestionsEndpoint)
  .middleware(Authentication)
