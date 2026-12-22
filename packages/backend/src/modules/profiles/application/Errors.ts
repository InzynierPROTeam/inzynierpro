import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class ProfileReadError extends Data.TaggedError('ProfileReadError')<{
  readonly cause: StorageFailure
}> {}

export const toProfileReadError = wrapCause(ProfileReadError)

export class ProfileWriteError extends Data.TaggedError('ProfileWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toProfileWriteError = wrapCause(ProfileWriteError)
