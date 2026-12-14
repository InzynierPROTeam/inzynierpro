import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class MaterialUpdatesReadError extends Data.TaggedError('MaterialUpdatesReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toMaterialUpdatesReadError = wrapCause(MaterialUpdatesReadError)

export class MaterialUpdatesWriteError extends Data.TaggedError('MaterialUpdatesWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toMaterialUpdatesWriteError = wrapCause(MaterialUpdatesWriteError)
