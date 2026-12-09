import { Data } from 'effect'

export class LoginSessionsReadError extends Data.TaggedError('LoginSessionsReadError')<{
  readonly cause: unknown
}> {}
