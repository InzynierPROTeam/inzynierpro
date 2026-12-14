import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class BackgroundJobsReadError extends Data.TaggedError('BackgroundJobsReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toBackgroundJobsReadError = wrapCause(BackgroundJobsReadError)
