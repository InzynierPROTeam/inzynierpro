import { MockExamUnavailableReason } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { MockExamRetryUnavailableReason } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Schema } from 'effect'
import { AttemptQuestion } from '~api-contracts/modules/mock-exams/responses.js'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
} from '~api-contracts/utils/api-error.js'

export class MockExamUnavailable extends Schema.TaggedError<
  MockExamUnavailable,
  { readonly brand: unique symbol }
>()(
  'MockExamUnavailable',
  {
    ...contractError('mock_exam_unavailable', 'The mock exam is not available on this path.'),
    reason: MockExamUnavailableReason,
  },
  ConflictAnnotations(),
) {}

export class MockExamRetryUnavailable extends Schema.TaggedError<
  MockExamRetryUnavailable,
  { readonly brand: unique symbol }
>()(
  'MockExamRetryUnavailable',
  {
    ...contractError(
      'mock_exam_retry_unavailable',
      'A mock exam retry cannot be started for this attempt.',
    ),
    reason: MockExamRetryUnavailableReason,
  },
  ConflictAnnotations(),
) {}

export class MockExamAttemptNotFound extends Schema.TaggedError<
  MockExamAttemptNotFound,
  { readonly brand: unique symbol }
>()(
  'MockExamAttemptNotFound',
  contractError('mock_exam_attempt_not_found', 'This mock exam attempt does not exist.'),
  NotFoundAnnotations(),
) {}

export class AttemptQuestionNotFound extends Schema.TaggedError<
  AttemptQuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'AttemptQuestionNotFound',
  contractError('attempt_question_not_found', 'This mock exam question does not exist.'),
  NotFoundAnnotations(),
) {}

export class MockExamAttemptNotInProgress extends Schema.TaggedError<
  MockExamAttemptNotInProgress,
  { readonly brand: unique symbol }
>()(
  'MockExamAttemptNotInProgress',
  contractError(
    'mock_exam_attempt_not_in_progress',
    'This mock exam attempt has already ended or its time is up.',
  ),
  ConflictAnnotations(),
) {}

export class MockExamAttemptPaused extends Schema.TaggedError<
  MockExamAttemptPaused,
  { readonly brand: unique symbol }
>()(
  'MockExamAttemptPaused',
  contractError(
    'mock_exam_attempt_paused',
    'This mock exam attempt is paused. Resume it to see and answer questions.',
  ),
  ConflictAnnotations(),
) {}

export class AttemptQuestionWithdrawn extends Schema.TaggedError<
  AttemptQuestionWithdrawn,
  { readonly brand: unique symbol }
>()(
  'AttemptQuestionWithdrawn',
  contractError(
    'attempt_question_withdrawn',
    'This question was withdrawn and can no longer be answered.',
  ),
  ConflictAnnotations(),
) {}

export class InvalidAttemptAnswer extends Schema.TaggedError<
  InvalidAttemptAnswer,
  { readonly brand: unique symbol }
>()(
  'InvalidAttemptAnswer',
  contractError('invalid_attempt_answer', 'The selected answer does not belong to this question.'),
  UnprocessableEntityAnnotations(),
) {}

export class AttemptQuestionConflict extends Schema.TaggedError<
  AttemptQuestionConflict,
  { readonly brand: unique symbol }
>()(
  'AttemptQuestionConflict',
  // CONTRACT: question is the current state the stale write was refused against.
  {
    ...contractError(
      'attempt_question_conflict',
      'This question changed elsewhere. Review its current state.',
    ),
    question: AttemptQuestion,
  },
  ConflictAnnotations(),
) {}
