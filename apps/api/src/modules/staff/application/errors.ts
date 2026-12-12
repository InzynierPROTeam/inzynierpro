import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'

export class StaffReadError extends Data.TaggedError('StaffReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export class StaffWriteError extends Data.TaggedError('StaffWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}
