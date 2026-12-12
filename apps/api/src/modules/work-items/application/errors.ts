import { Data, type Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'

export class WorkError extends Data.TaggedError('WorkError')<{
  cause: SqlError.SqlError | Schema.SchemaError | PersistedQueue.PersistedQueueError
}> {}
