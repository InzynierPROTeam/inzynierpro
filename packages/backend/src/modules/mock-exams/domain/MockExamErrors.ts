import { InvalidExamBlueprintReason } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { MockExamUnavailableReason } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { MockExamRetryUnavailableReason } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Schema } from 'effect'

import { AttemptQuestion } from './AttemptQuestion.js'

export class InvalidExamBlueprint extends Schema.TaggedError<
  InvalidExamBlueprint,
  { readonly brand: unique symbol }
>()('InvalidExamBlueprint', { reason: InvalidExamBlueprintReason }) {}

export class MockExamUnavailable extends Schema.TaggedError<
  MockExamUnavailable,
  { readonly brand: unique symbol }
>()('MockExamUnavailable', { reason: MockExamUnavailableReason }) {}

export class MockExamRetryUnavailable extends Schema.TaggedError<
  MockExamRetryUnavailable,
  { readonly brand: unique symbol }
>()('MockExamRetryUnavailable', { reason: MockExamRetryUnavailableReason }) {}

export class MockExamAttemptNotInProgress extends Schema.TaggedError<
  MockExamAttemptNotInProgress,
  { readonly brand: unique symbol }
>()('MockExamAttemptNotInProgress', {}) {}

export class MockExamAttemptPaused extends Schema.TaggedError<
  MockExamAttemptPaused,
  { readonly brand: unique symbol }
>()('MockExamAttemptPaused', {}) {}

export class AttemptExpired extends Schema.TaggedError<
  AttemptExpired,
  { readonly brand: unique symbol }
>()('AttemptExpired', {}) {}

export class AttemptDeadlineNotReached extends Schema.TaggedError<
  AttemptDeadlineNotReached,
  { readonly brand: unique symbol }
>()('AttemptDeadlineNotReached', {}) {}

export class AttemptQuestionWithdrawn extends Schema.TaggedError<
  AttemptQuestionWithdrawn,
  { readonly brand: unique symbol }
>()('AttemptQuestionWithdrawn', {}) {}

export class InvalidAttemptAnswer extends Schema.TaggedError<
  InvalidAttemptAnswer,
  { readonly brand: unique symbol }
>()('InvalidAttemptAnswer', {}) {}

export class AttemptQuestionConflict extends Schema.TaggedError<
  AttemptQuestionConflict,
  { readonly brand: unique symbol }
>()('AttemptQuestionConflict', { current: AttemptQuestion }) {}
