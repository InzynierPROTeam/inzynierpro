import { type Cause, Data, type Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class SubmissionsReadError extends Data.TaggedError('SubmissionsReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toSubmissionsReadError = wrapCause(SubmissionsReadError)

export class SubmissionsWriteError extends Data.TaggedError('SubmissionsWriteError')<{
  readonly cause:
    | SqlError.SqlError
    | Schema.SchemaError
    | Cause.NoSuchElementError
    | PersistedQueue.PersistedQueueError
}> {}

export const toSubmissionsWriteError = wrapCause(SubmissionsWriteError)
