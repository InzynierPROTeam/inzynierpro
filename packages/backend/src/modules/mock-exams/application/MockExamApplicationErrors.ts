import { Schema } from 'effect'

export class ExamBlueprintNotFound extends Schema.TaggedError<
  ExamBlueprintNotFound,
  { readonly brand: unique symbol }
>()('ExamBlueprintNotFound', {}) {}

export class MockExamAttemptNotFound extends Schema.TaggedError<
  MockExamAttemptNotFound,
  { readonly brand: unique symbol }
>()('MockExamAttemptNotFound', {}) {}

export class AttemptQuestionNotFound extends Schema.TaggedError<
  AttemptQuestionNotFound,
  { readonly brand: unique symbol }
>()('AttemptQuestionNotFound', {}) {}
