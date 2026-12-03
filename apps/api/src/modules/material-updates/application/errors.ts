import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'

export class MaterialUpdatesReadError extends Data.TaggedError('MaterialUpdatesReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export class MaterialUpdatesWriteError extends Data.TaggedError('MaterialUpdatesWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}
