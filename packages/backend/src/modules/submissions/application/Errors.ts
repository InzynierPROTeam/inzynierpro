import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class SubmissionsReadError extends Data.TaggedError('SubmissionsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toSubmissionsReadError = wrapCause(SubmissionsReadError)

export class SubmissionsWriteError extends Data.TaggedError('SubmissionsWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toSubmissionsWriteError = wrapCause(SubmissionsWriteError)
