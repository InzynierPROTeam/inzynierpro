import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class XpReadError extends Data.TaggedError('XpReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toXpReadError = wrapCause(XpReadError)

export class XpWriteError extends Data.TaggedError('XpWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toXpWriteError = wrapCause(XpWriteError)
