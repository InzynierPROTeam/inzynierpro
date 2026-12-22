import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class LoginSessionsReadError extends Data.TaggedError('LoginSessionsReadError')<{
  readonly cause: unknown
}> {}

export const toLoginSessionsReadError = wrapCause(LoginSessionsReadError)

export class UserLockError extends Data.TaggedError('UserLockError')<{
  readonly cause: StorageFailure
}> {}

export const toUserLockError = wrapCause(UserLockError)
