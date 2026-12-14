import type { Cause, Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'

export type StorageFailure =
  | SqlError.SqlError
  | Schema.SchemaError
  | Cause.NoSuchElementError
  | Cause.UnknownError
  | PersistedQueue.PersistedQueueError
