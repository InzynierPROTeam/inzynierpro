import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class NotificationsReadError extends Data.TaggedError('NotificationsReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toNotificationsReadError = wrapCause(NotificationsReadError)

export class NotificationsWriteError extends Data.TaggedError('NotificationsWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toNotificationsWriteError = wrapCause(NotificationsWriteError)
