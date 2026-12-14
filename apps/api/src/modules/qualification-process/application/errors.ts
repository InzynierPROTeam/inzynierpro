import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class QualificationProcessReadError extends Data.TaggedError(
  'QualificationProcessReadError',
)<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toQualificationProcessReadError = wrapCause(QualificationProcessReadError)

export class QualificationProcessWriteError extends Data.TaggedError(
  'QualificationProcessWriteError',
)<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toQualificationProcessWriteError = wrapCause(QualificationProcessWriteError)
