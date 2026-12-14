import { type Cause, Data, type Schema } from 'effect'
import type { PersistedQueue } from 'effect/persistence'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class WorkError extends Data.TaggedError('WorkError')<{
  cause:
    | SqlError.SqlError
    | Schema.SchemaError
    | Cause.NoSuchElementError
    | PersistedQueue.PersistedQueueError
}> {}

export const toWorkError = wrapCause(WorkError)
