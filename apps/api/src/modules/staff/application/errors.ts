import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class StaffReadError extends Data.TaggedError('StaffReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toStaffReadError = wrapCause(StaffReadError)

export class StaffWriteError extends Data.TaggedError('StaffWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toStaffWriteError = wrapCause(StaffWriteError)
