import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { PathParams } from '~api-contracts/modules/preparation/requests.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'

import {
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
} from './errors.js'
import { MySubmissionsQuery, ReportQuestionPayload } from './requests.js'
import { MySubmissionsResponse, QuestionReportSubmission } from './responses.js'

export const ReportQuestionEndpoint = HttpApiEndpoint.post(
  'ReportQuestion',
  '/paths/:qualificationPathId/question-reports',
  {
    params: PathParams,
    payload: ReportQuestionPayload,
    success: QuestionReportSubmission,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      QuestionReportTargetNotFound,
      QuestionReportCommentRequired,
      QuestionAlreadyReported,
    ],
  },
)

export const GetMySubmissionsEndpoint = HttpApiEndpoint.get('GetMySubmissions', '/mine', {
  query: MySubmissionsQuery,
  success: MySubmissionsResponse,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest],
})

export const SubmissionsApi = HttpApiGroup.make('Submissions')
  .add(ReportQuestionEndpoint)
  .add(GetMySubmissionsEndpoint)
  .middleware(Authentication)
  .prefix('/submissions')
