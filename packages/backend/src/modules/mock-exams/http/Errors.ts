import {
  AttemptQuestionConflict,
  AttemptQuestionNotFound,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import { Effect } from 'effect'
import type {
  AttemptQuestionConflict as StaleAttemptQuestion,
  MockExamRetryUnavailable as UnavailableMockExamRetry,
  MockExamUnavailable as UnavailableMockExam,
} from '~backend/modules/mock-exams/domain/Errors.js'
import { toAttemptQuestionDto } from '~backend/modules/mock-exams/http/Mappers.js'

export const mockExamUnavailable = (error: UnavailableMockExam) =>
  Effect.fail(new MockExamUnavailable({ reason: error.reason }))

export const mockExamRetryUnavailable = (error: UnavailableMockExamRetry) =>
  Effect.fail(new MockExamRetryUnavailable({ reason: error.reason }))

export const attemptQuestionNotFound = Effect.fail(new AttemptQuestionNotFound())

export const mockExamAttemptNotInProgress = Effect.fail(new MockExamAttemptNotInProgress())

export const mockExamAttemptPaused = Effect.fail(new MockExamAttemptPaused())

export const attemptQuestionWithdrawn = Effect.fail(new AttemptQuestionWithdrawn())

export const invalidAttemptAnswer = Effect.fail(new InvalidAttemptAnswer())

export const attemptQuestionConflict = (error: StaleAttemptQuestion) =>
  Effect.fail(new AttemptQuestionConflict({ question: toAttemptQuestionDto(error.current) }))
