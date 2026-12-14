import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class BackgroundJobsReadError extends Data.TaggedError('BackgroundJobsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toBackgroundJobsReadError = wrapCause(BackgroundJobsReadError)
