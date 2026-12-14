import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class StudyReadError extends Data.TaggedError('StudyReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toStudyReadError = wrapCause(StudyReadError)

export class StudyWriteError extends Data.TaggedError('StudyWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toStudyWriteError = wrapCause(StudyWriteError)

export class QuestionNoteWriteError extends Data.TaggedError('QuestionNoteWriteError')<{
  readonly reason: string
}> {}
