import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { PathParams } from '~api-contracts/modules/preparation/requests.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import {
  ExamFeedbackSessionNotCurrent,
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
  RecalledQuestionSetContextInvalid,
} from './errors.js'
import {
  DismissExamFeedbackPayload,
  ExamFeedbackParams,
  ReportQuestionPayload,
  SaveExamFeedbackPayload,
  SubmitAppReportPayload,
  SubmitRecalledQuestionSetPayload,
} from './requests.js'
import {
  AppReportSubmission,
  ExamFeedback,
  SavedExamFeedback,
  PathExamFeedbackResponse,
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

export const SubmitAppReportEndpoint = HttpApiEndpoint.post('SubmitAppReport', '/app-reports', {
  payload: SubmitAppReportPayload,
  success: AppReportSubmission,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest],
})

export const GetMySubmissionsEndpoint = HttpApiEndpoint.get('GetMySubmissions', '/mine', {
  query: CursorPagination,
  success: MySubmissionsResponse,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest],
})

export const GetExamFeedbackEndpoint = HttpApiEndpoint.get(
  'GetExamFeedback',
  '/paths/:qualificationPathId/exam-feedback',
  {
    params: PathParams,
    success: PathExamFeedbackResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const SaveExamFeedbackEndpoint = HttpApiEndpoint.put(
  'SaveExamFeedback',
  '/paths/:qualificationPathId/exam-feedback/:examPart',
  {
    params: ExamFeedbackParams,
    payload: SaveExamFeedbackPayload,
    success: SavedExamFeedback,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      ExamFeedbackSessionNotCurrent,
    ],
  },
)

export const DismissExamFeedbackEndpoint = HttpApiEndpoint.put(
  'DismissExamFeedback',
  '/paths/:qualificationPathId/exam-feedback/:examPart/dismissal',
  {
    params: ExamFeedbackParams,
    payload: DismissExamFeedbackPayload,
    success: ExamFeedback,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      ExamFeedbackSessionNotCurrent,
    ],
  },
)

export const SubmissionsApi = HttpApiGroup.make('Submissions')
  .add(ReportQuestionEndpoint)
  .add(SubmitRecalledQuestionSetEndpoint)
  .add(SubmitAppReportEndpoint)
  .add(GetMySubmissionsEndpoint)
  .add(GetExamFeedbackEndpoint)
  .add(SaveExamFeedbackEndpoint)
  .add(DismissExamFeedbackEndpoint)
  .middleware(Authentication)
  .prefix('/submissions')
