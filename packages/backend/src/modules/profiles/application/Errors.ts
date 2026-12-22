import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class ProfileReadError extends Data.TaggedError('ProfileReadError')<{
  readonly cause: StorageFailure
}> {}

export const toProfileReadError = wrapCause(ProfileReadError)

export class ProfileWriteError extends Data.TaggedError('ProfileWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toProfileWriteError = wrapCause(ProfileWriteError)
