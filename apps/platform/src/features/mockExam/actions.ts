import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  abandonMockExamAttempt,
  type AbandonMockExamAttemptRequest,
  finishMockExamAttempt,
  type FinishMockExamAttemptRequest,
  flagAttemptQuestion,
  type FlagAttemptQuestionRequest,
  pauseMockExamAttempt,
  type PauseMockExamAttemptRequest,
  retryMockExamAttempt,
  type RetryMockExamAttemptRequest,
  resumeMockExamAttempt,
  type ResumeMockExamAttemptRequest,
  saveAttemptAnswer,
  type SaveAttemptAnswerRequest,
  startMockExamAttempt,
  type StartMockExamAttemptRequest,
} from '@inzpro/api-client/modules/mock-exams'
import { Effect } from 'effect'
import { apiHttpClient } from '~platform/lib/api-client'

const missingAttempt = { MockExamAttemptNotFound: () => Effect.succeed(null) }

export const startAttempt = (req: StartMockExamAttemptRequest) =>
  runApi(startMockExamAttempt(req), apiHttpClient)

export const retryAttempt = (req: RetryMockExamAttemptRequest) =>
  runApi(retryMockExamAttempt(req), apiHttpClient)

export const saveAnswer = (req: SaveAttemptAnswerRequest) =>
  runApi(saveAttemptAnswer(req), apiHttpClient)

export const flagQuestion = (req: FlagAttemptQuestionRequest) =>
  runApi(flagAttemptQuestion(req), apiHttpClient)

export const pauseExam = (req: PauseMockExamAttemptRequest) =>
  runApi(pauseMockExamAttempt(req).pipe(Effect.catchTags(missingAttempt)), apiHttpClient)

export const resumeExam = (req: ResumeMockExamAttemptRequest) =>
  runApi(resumeMockExamAttempt(req).pipe(Effect.catchTags(missingAttempt)), apiHttpClient)

export const finishExam = (req: FinishMockExamAttemptRequest) =>
  runApi(finishMockExamAttempt(req).pipe(Effect.catchTags(missingAttempt)), apiHttpClient)

export const abandonExam = (req: AbandonMockExamAttemptRequest) =>
  runApi(abandonMockExamAttempt(req).pipe(Effect.catchTags(missingAttempt)), apiHttpClient)
