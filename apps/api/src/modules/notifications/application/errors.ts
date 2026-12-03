import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'

export class NotificationsReadError extends Data.TaggedError('NotificationsReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export class NotificationsWriteError extends Data.TaggedError('NotificationsWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}
