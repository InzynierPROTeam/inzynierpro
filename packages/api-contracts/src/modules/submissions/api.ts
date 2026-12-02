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
  RecalledQuestionSetContextInvalid,
} from './errors.js'
import {
  MySubmissionsQuery,
  ReportQuestionPayload,
  SubmitRecalledQuestionSetPayload,
} from './requests.js'
import {
  MySubmissionsResponse,
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
} from './responses.js'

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

export const SubmitRecalledQuestionSetEndpoint = HttpApiEndpoint.post(
  'SubmitRecalledQuestionSet',
  '/paths/:qualificationPathId/recalled-question-sets',
  {
    params: PathParams,
    payload: SubmitRecalledQuestionSetPayload,
    success: RecalledQuestionSetSubmission,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      RecalledQuestionSetContextInvalid,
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
  .add(SubmitRecalledQuestionSetEndpoint)
  .add(GetMySubmissionsEndpoint)
  .middleware(Authentication)
  .prefix('/submissions')
