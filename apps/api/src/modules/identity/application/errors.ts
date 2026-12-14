import { Data } from 'effect'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class LoginSessionsReadError extends Data.TaggedError('LoginSessionsReadError')<{
  readonly cause: unknown
}> {}

export const toLoginSessionsReadError = wrapCause(LoginSessionsReadError)
