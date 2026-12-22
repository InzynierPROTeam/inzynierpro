import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class PreparationReadError extends Data.TaggedError('PreparationReadError')<{
  readonly cause: StorageFailure
}> {}

export const toPreparationReadError = wrapCause(PreparationReadError)

export class PreparationWriteError extends Data.TaggedError('PreparationWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toPreparationWriteError = wrapCause(PreparationWriteError)
