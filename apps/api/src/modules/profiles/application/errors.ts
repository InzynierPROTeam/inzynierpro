import { Data, type Cause, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class ProfileReadError extends Data.TaggedError('ProfileReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toProfileReadError = wrapCause(ProfileReadError)

export class ProfileWriteError extends Data.TaggedError('ProfileWriteError')<{
  readonly cause: Cause.UnknownError | Schema.SchemaError
}> {}

export const toProfileWriteError = wrapCause(ProfileWriteError)
