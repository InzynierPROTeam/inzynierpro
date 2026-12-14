import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class StreakReadError extends Data.TaggedError('StreakReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toStreakReadError = wrapCause(StreakReadError)

export class StreakWriteError extends Data.TaggedError('StreakWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toStreakWriteError = wrapCause(StreakWriteError)
