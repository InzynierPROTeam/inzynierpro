import { type Cause, Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class LearningContentWriteError extends Data.TaggedError('LearningContentWriteError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError | Cause.NoSuchElementError
}> {}

export const toLearningContentWriteError = wrapCause(LearningContentWriteError)

export class LearningContentReadError extends Data.TaggedError('LearningContentReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toLearningContentReadError = wrapCause(LearningContentReadError)

export class FileStorageError extends Data.TaggedError('FileStorageError')<{
  readonly cause: unknown
}> {}

export const toFileStorageError = wrapCause(FileStorageError)
