import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class ContentCatalogueReadError extends Data.TaggedError('ContentCatalogueReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toContentCatalogueReadError = wrapCause(ContentCatalogueReadError)
