import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class LoginSessionsReadError extends Data.TaggedError('LoginSessionsReadError')<{
  readonly cause: unknown
}> {}

export const toLoginSessionsReadError = wrapCause(LoginSessionsReadError)

export class UserLockError extends Data.TaggedError('UserLockError')<{
  readonly cause: StorageFailure
}> {}

export const toUserLockError = wrapCause(UserLockError)
