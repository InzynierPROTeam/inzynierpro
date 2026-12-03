import { Data, type Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'

export class AccountDeletionWriteError extends Data.TaggedError('AccountDeletionWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | PersistedQueue.PersistedQueueError
}> {}

export class AccountSessionsRevocationError extends Data.TaggedError(
  'AccountSessionsRevocationError',
)<{
  readonly cause: unknown
}> {}
