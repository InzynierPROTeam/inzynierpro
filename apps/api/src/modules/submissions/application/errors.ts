import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'

export class SubmissionsReadError extends Data.TaggedError('SubmissionsReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export class SubmissionsWriteError extends Data.TaggedError('SubmissionsWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}
