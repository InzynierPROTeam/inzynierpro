import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class ContentCatalogueReadError extends Data.TaggedError('ContentCatalogueReadError')<{
  readonly cause: StorageFailure
}> {}

export const toContentCatalogueReadError = wrapCause(ContentCatalogueReadError)
