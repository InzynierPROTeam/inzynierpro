import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  AccountReadLimit,
  AccountWriteLimit,
  SubmissionAttemptLimit,
} from '~api-contracts/middleware/rate-limit/api.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { PathParams } from '~api-contracts/modules/preparation/requests.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import {
  ExamFeedbackSessionNotCurrent,
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
  RecalledQuestionSetContextInvalid,
  SubmissionIdReused,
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
      InvalidRequest,
      PathAccessDenied,
      QuestionReportTargetNotFound,
      QuestionReportCommentRequired,
      QuestionAlreadyReported,
    ],
  },
).middleware(SubmissionAttemptLimit)

export const SubmitRecalledQuestionSetEndpoint = HttpApiEndpoint.post(
  'SubmitRecalledQuestionSet',
  '/paths/:qualificationPathId/recalled-question-sets',
  {
    params: PathParams,
    payload: SubmitRecalledQuestionSetPayload,
    success: RecalledQuestionSetSubmission,
    error: [
      InvalidRequest,
      PathAccessDenied,
      RecalledQuestionSetContextInvalid,
      SubmissionIdReused,
    ],
  },
).middleware(SubmissionAttemptLimit)

export const SubmitAppReportEndpoint = HttpApiEndpoint.post('SubmitAppReport', '/app-reports', {
  payload: SubmitAppReportPayload,
  success: AppReportSubmission,
  error: [InvalidRequest, SubmissionIdReused],
}).middleware(SubmissionAttemptLimit)

export const GetMySubmissionsEndpoint = HttpApiEndpoint.get('GetMySubmissions', '/mine', {
  query: CursorPagination,
  success: MySubmissionsResponse,
  error: [InvalidRequest],
}).middleware(AccountReadLimit)

export const GetExamFeedbackEndpoint = HttpApiEndpoint.get(
  'GetExamFeedback',
  '/paths/:qualificationPathId/exam-feedback',
  {
    params: PathParams,
    success: PathExamFeedbackResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const SaveExamFeedbackEndpoint = HttpApiEndpoint.put(
  'SaveExamFeedback',
  '/paths/:qualificationPathId/exam-feedback/:examPart',
  {
    params: ExamFeedbackParams,
    payload: SaveExamFeedbackPayload,
    success: SavedExamFeedback,
    error: [InvalidRequest, PathAccessDenied, ExamFeedbackSessionNotCurrent],
  },
).middleware(AccountWriteLimit)

export const DismissExamFeedbackEndpoint = HttpApiEndpoint.put(
  'DismissExamFeedback',
  '/paths/:qualificationPathId/exam-feedback/:examPart/dismissal',
  {
    params: ExamFeedbackParams,
    payload: DismissExamFeedbackPayload,
    success: ExamFeedback,
    error: [InvalidRequest, PathAccessDenied, ExamFeedbackSessionNotCurrent],
  },
).middleware(AccountWriteLimit)

export const SubmissionIntakeApi = HttpApiGroup.make('SubmissionIntake')
  .add(ReportQuestionEndpoint)
  .add(SubmitRecalledQuestionSetEndpoint)
  .add(SubmitAppReportEndpoint)
  .middleware(Authentication)
  .prefix('/submissions')

export const SubmissionsApi = HttpApiGroup.make('Submissions')
  .add(GetMySubmissionsEndpoint)
  .add(GetExamFeedbackEndpoint)
  .add(SaveExamFeedbackEndpoint)
  .add(DismissExamFeedbackEndpoint)
  .middleware(Authentication)
  .prefix('/submissions')
