import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class ContentCatalogueReadError extends Data.TaggedError('ContentCatalogueReadError')<{
  readonly cause: StorageFailure
}> {}

export const toContentCatalogueReadError = wrapCause(ContentCatalogueReadError)
