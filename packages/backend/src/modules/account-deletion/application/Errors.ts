import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class AccountDeletionWriteError extends Data.TaggedError('AccountDeletionWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toAccountDeletionWriteError = wrapCause(AccountDeletionWriteError)

export class AccountSessionsRevocationError extends Data.TaggedError(
  'AccountSessionsRevocationError',
)<{
  readonly cause: unknown
}> {}
