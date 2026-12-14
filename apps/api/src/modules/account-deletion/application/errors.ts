import { Data, type Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class AccountDeletionWriteError extends Data.TaggedError('AccountDeletionWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | PersistedQueue.PersistedQueueError
}> {}

export const toAccountDeletionWriteError = wrapCause(AccountDeletionWriteError)

export class AccountSessionsRevocationError extends Data.TaggedError(
  'AccountSessionsRevocationError',
)<{
  readonly cause: unknown
}> {}
