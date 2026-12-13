import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'

export class ContentCatalogueReadError extends Data.TaggedError('ContentCatalogueReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}
