import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class PreparationReadError extends Data.TaggedError('PreparationReadError')<{
  readonly cause: StorageFailure
}> {}

export const toPreparationReadError = wrapCause(PreparationReadError)

export class PreparationWriteError extends Data.TaggedError('PreparationWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toPreparationWriteError = wrapCause(PreparationWriteError)
