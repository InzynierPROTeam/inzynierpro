import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class WorkError extends Data.TaggedError('WorkError')<{
  cause: StorageFailure
}> {}

export const toWorkError = wrapCause(WorkError)
