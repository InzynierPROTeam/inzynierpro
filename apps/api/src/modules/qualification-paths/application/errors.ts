import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class QualificationPathsReadError extends Data.TaggedError('QualificationPathsReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toQualificationPathsReadError = wrapCause(QualificationPathsReadError)

export class QualificationPathsWriteError extends Data.TaggedError('QualificationPathsWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toQualificationPathsWriteError = wrapCause(QualificationPathsWriteError)
