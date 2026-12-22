import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class MaterialUpdatesReadError extends Data.TaggedError('MaterialUpdatesReadError')<{
  readonly cause: StorageFailure
}> {}

export const toMaterialUpdatesReadError = wrapCause(MaterialUpdatesReadError)

export class MaterialUpdatesWriteError extends Data.TaggedError('MaterialUpdatesWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toMaterialUpdatesWriteError = wrapCause(MaterialUpdatesWriteError)
