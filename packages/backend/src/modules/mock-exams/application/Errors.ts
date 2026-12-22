import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class MockExamReadError extends Data.TaggedError('MockExamReadError')<{
  readonly cause: StorageFailure
}> {}

export const toMockExamReadError = wrapCause(MockExamReadError)

export class MockExamWriteError extends Data.TaggedError('MockExamWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toMockExamWriteError = wrapCause(MockExamWriteError)
