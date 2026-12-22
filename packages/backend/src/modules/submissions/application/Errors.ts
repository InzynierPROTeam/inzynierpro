import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class SubmissionsReadError extends Data.TaggedError('SubmissionsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toSubmissionsReadError = wrapCause(SubmissionsReadError)

export class SubmissionsWriteError extends Data.TaggedError('SubmissionsWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toSubmissionsWriteError = wrapCause(SubmissionsWriteError)
