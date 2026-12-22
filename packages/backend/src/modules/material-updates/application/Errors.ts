import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class MaterialUpdatesReadError extends Data.TaggedError('MaterialUpdatesReadError')<{
  readonly cause: StorageFailure
}> {}

export const toMaterialUpdatesReadError = wrapCause(MaterialUpdatesReadError)

export class MaterialUpdatesWriteError extends Data.TaggedError('MaterialUpdatesWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toMaterialUpdatesWriteError = wrapCause(MaterialUpdatesWriteError)
