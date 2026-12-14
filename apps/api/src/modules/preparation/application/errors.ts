import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class PreparationReadError extends Data.TaggedError('PreparationReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toPreparationReadError = wrapCause(PreparationReadError)

export class PreparationWriteError extends Data.TaggedError('PreparationWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toPreparationWriteError = wrapCause(PreparationWriteError)
