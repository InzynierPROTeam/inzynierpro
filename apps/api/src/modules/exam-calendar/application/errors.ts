import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class ExamCalendarReadError extends Data.TaggedError('ExamCalendarReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toExamCalendarReadError = wrapCause(ExamCalendarReadError)

export class ExamCalendarWriteError extends Data.TaggedError('ExamCalendarWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toExamCalendarWriteError = wrapCause(ExamCalendarWriteError)
