import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class BackgroundJobsReadError extends Data.TaggedError('BackgroundJobsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toBackgroundJobsReadError = wrapCause(BackgroundJobsReadError)
