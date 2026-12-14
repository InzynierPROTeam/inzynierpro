import { type Cause, Data, type Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class MockExamReadError extends Data.TaggedError('MockExamReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toMockExamReadError = wrapCause(MockExamReadError)

export class MockExamWriteError extends Data.TaggedError('MockExamWriteError')<{
  readonly cause:
    | SqlError.SqlError
    | Schema.SchemaError
    | Cause.NoSuchElementError
    | PersistedQueue.PersistedQueueError
}> {}

export const toMockExamWriteError = wrapCause(MockExamWriteError)
