import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'

export class QualificationProcessReadError extends Data.TaggedError(
  'QualificationProcessReadError',
)<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export class QualificationProcessWriteError extends Data.TaggedError(
  'QualificationProcessWriteError',
)<{
  readonly cause: SqlError.SqlError
}> {}
