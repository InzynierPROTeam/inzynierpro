import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import {
  AttemptQuestionConflict,
  AttemptQuestionNotFound,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptNotFound,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '~api-contracts/modules/mock-exams/errors.js'
import {
  AttemptQuestionParams,
  FlagAttemptQuestionPayload,
  MockExamAttemptParams,
  MockExamPathParams,
  SaveAttemptAnswerPayload,
} from '~api-contracts/modules/mock-exams/requests.js'
import {
  AttemptReviewResponse,
  MockExamHistoryResponse,
} from '~api-contracts/modules/mock-exams/responses.js'
import {
  AttemptQuestionResponse,
  FlagAttemptQuestionResponse,
  FinishMockExamAttemptResponse,
  LatestMockExamAttemptResponse,
  MockExamAttempt,
  MockExamAttemptResponse,
  MockExamPreviewResponse,
  SaveAttemptAnswerResponse,
  StartMockExamAttemptResponse,
} from '~api-contracts/modules/mock-exams/responses.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const GetMockExamPreviewEndpoint = HttpApiEndpoint.get(
  'GetMockExamPreview',
  '/paths/:qualificationPathId/preview',
  {
    params: MockExamPathParams,
    success: MockExamPreviewResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const StartMockExamAttemptEndpoint = HttpApiEndpoint.post(
  'StartMockExamAttempt',
  '/paths/:qualificationPathId/attempts',
  {
    params: MockExamPathParams,
    success: StartMockExamAttemptResponse,
    error: [PathAccessDenied, MockExamUnavailable],
  },
).middleware(AccountWriteLimit)

export const GetLatestMockExamAttemptEndpoint = HttpApiEndpoint.get(
  'GetLatestMockExamAttempt',
  '/paths/:qualificationPathId/latest-attempt',
  {
    params: MockExamPathParams,
    success: LatestMockExamAttemptResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const RetryMockExamAttemptEndpoint = HttpApiEndpoint.post(
  'RetryMockExamAttempt',
  '/paths/:qualificationPathId/attempts/:attemptId/retry',
  {
    params: MockExamAttemptParams,
    success: StartMockExamAttemptResponse,
    error: [PathAccessDenied, MockExamRetryUnavailable],
  },
).middleware(AccountWriteLimit)

export const GetMockExamAttemptEndpoint = HttpApiEndpoint.get(
  'GetMockExamAttempt',
  '/paths/:qualificationPathId/attempts/:attemptId',
  {
    params: MockExamAttemptParams,
    success: MockExamAttemptResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetAttemptQuestionEndpoint = HttpApiEndpoint.get(
  'GetAttemptQuestion',
  '/paths/:qualificationPathId/attempts/:attemptId/questions/:position',
  {
    params: AttemptQuestionParams,
    success: AttemptQuestionResponse,
    error: [PathAccessDenied, MockExamAttemptPaused],
  },
).middleware(AccountReadLimit)

// CONTRACT: An otherwise valid write matching the current value ignores expectedVersion and returns the current version.
export const SaveAttemptAnswerEndpoint = HttpApiEndpoint.put(
  'SaveAttemptAnswer',
  '/paths/:qualificationPathId/attempts/:attemptId/questions/:position/answer',
  {
    params: AttemptQuestionParams,
    payload: SaveAttemptAnswerPayload,
    success: SaveAttemptAnswerResponse,
    error: [
      PathAccessDenied,
      AttemptQuestionNotFound,
      MockExamAttemptNotInProgress,
      MockExamAttemptPaused,
      AttemptQuestionWithdrawn,
      InvalidAttemptAnswer,
      AttemptQuestionConflict,
    ],
  },
).middleware(AccountWriteLimit)

// CONTRACT: The flag has no version of its own: the last write wins and never makes a draft answer stale.
export const FlagAttemptQuestionEndpoint = HttpApiEndpoint.put(
  'FlagAttemptQuestion',
  '/paths/:qualificationPathId/attempts/:attemptId/questions/:position/flag',
  {
    params: AttemptQuestionParams,
    payload: FlagAttemptQuestionPayload,
    success: FlagAttemptQuestionResponse,
    error: [
      PathAccessDenied,
      AttemptQuestionNotFound,
      MockExamAttemptNotInProgress,
      MockExamAttemptPaused,
    ],
  },
).middleware(AccountWriteLimit)

export const PauseMockExamAttemptEndpoint = HttpApiEndpoint.post(
  'PauseMockExamAttempt',
  '/paths/:qualificationPathId/attempts/:attemptId/pause',
  {
    params: MockExamAttemptParams,
    success: MockExamAttempt,
    error: [PathAccessDenied, MockExamAttemptNotFound, MockExamAttemptNotInProgress],
  },
).middleware(AccountWriteLimit)

export const ResumeMockExamAttemptEndpoint = HttpApiEndpoint.post(
  'ResumeMockExamAttempt',
  '/paths/:qualificationPathId/attempts/:attemptId/resume',
  {
    params: MockExamAttemptParams,
    success: MockExamAttempt,
    error: [PathAccessDenied, MockExamAttemptNotFound, MockExamAttemptNotInProgress],
  },
).middleware(AccountWriteLimit)

export const FinishMockExamAttemptEndpoint = HttpApiEndpoint.post(
  'FinishMockExamAttempt',
  '/paths/:qualificationPathId/attempts/:attemptId/finish',
  {
    params: MockExamAttemptParams,
    success: FinishMockExamAttemptResponse,
    error: [PathAccessDenied, MockExamAttemptNotFound, MockExamAttemptNotInProgress],
  },
).middleware(AccountWriteLimit)

export const AbandonMockExamAttemptEndpoint = HttpApiEndpoint.post(
  'AbandonMockExamAttempt',
  '/paths/:qualificationPathId/attempts/:attemptId/abandon',
  {
    params: MockExamAttemptParams,
    success: MockExamAttempt,
    error: [PathAccessDenied, MockExamAttemptNotFound, MockExamAttemptNotInProgress],
  },
).middleware(AccountWriteLimit)

export const GetAttemptReviewEndpoint = HttpApiEndpoint.get(
  'GetAttemptReview',
  '/paths/:qualificationPathId/attempts/:attemptId/review',
  {
    params: MockExamAttemptParams,
    query: CursorPagination,
    success: AttemptReviewResponse,
    error: [PathAccessDenied, InvalidRequest],
  },
).middleware(AccountReadLimit)

export const GetMockExamHistoryEndpoint = HttpApiEndpoint.get(
  'GetMockExamHistory',
  '/paths/:qualificationPathId/history',
  {
    params: MockExamPathParams,
    query: CursorPagination,
    success: MockExamHistoryResponse,
    error: [PathAccessDenied, InvalidRequest],
  },
).middleware(AccountReadLimit)

export const MockExamsApi = HttpApiGroup.make('MockExams')
  .add(GetMockExamPreviewEndpoint)
  .add(StartMockExamAttemptEndpoint)
  .add(RetryMockExamAttemptEndpoint)
  .add(GetMockExamAttemptEndpoint)
  .add(GetAttemptQuestionEndpoint)
  .add(SaveAttemptAnswerEndpoint)
  .add(FlagAttemptQuestionEndpoint)
  .add(PauseMockExamAttemptEndpoint)
  .add(ResumeMockExamAttemptEndpoint)
  .add(FinishMockExamAttemptEndpoint)
  .add(AbandonMockExamAttemptEndpoint)
  .add(GetAttemptReviewEndpoint)
  .add(GetMockExamHistoryEndpoint)
  .add(GetLatestMockExamAttemptEndpoint)
  .middleware(Authentication)
  .prefix('/mock-exams')
