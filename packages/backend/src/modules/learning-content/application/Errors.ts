import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class LearningContentWriteError extends Data.TaggedError('LearningContentWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toLearningContentWriteError = wrapCause(LearningContentWriteError)

export class LearningContentReadError extends Data.TaggedError('LearningContentReadError')<{
  readonly cause: StorageFailure
}> {}

export const toLearningContentReadError = wrapCause(LearningContentReadError)

export class FileStorageError extends Data.TaggedError('FileStorageError')<{
  readonly cause: unknown
}> {}

export const toFileStorageError = wrapCause(FileStorageError)

export class EliReadError extends Data.TaggedError('EliReadError')<{
  readonly cause: StorageFailure
}> {}

export const toEliReadError = wrapCause(EliReadError)

export class EliDocumentParseError extends Data.TaggedError('EliDocumentParseError')<{
  readonly cause: StorageFailure
}> {}

export const toEliDocumentParseError = wrapCause(EliDocumentParseError)
