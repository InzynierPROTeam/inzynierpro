import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class MockExamReadError extends Data.TaggedError('MockExamReadError')<{
  readonly cause: StorageFailure
}> {}

export const toMockExamReadError = wrapCause(MockExamReadError)

export class MockExamWriteError extends Data.TaggedError('MockExamWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toMockExamWriteError = wrapCause(MockExamWriteError)
