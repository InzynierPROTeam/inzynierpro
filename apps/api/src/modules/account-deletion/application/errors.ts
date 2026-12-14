import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class AccountDeletionWriteError extends Data.TaggedError('AccountDeletionWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toAccountDeletionWriteError = wrapCause(AccountDeletionWriteError)

export class AccountSessionsRevocationError extends Data.TaggedError(
  'AccountSessionsRevocationError',
)<{
  readonly cause: unknown
}> {}
