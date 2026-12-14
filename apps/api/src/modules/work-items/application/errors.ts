import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class WorkError extends Data.TaggedError('WorkError')<{
  cause: StorageFailure
}> {}

export const toWorkError = wrapCause(WorkError)
