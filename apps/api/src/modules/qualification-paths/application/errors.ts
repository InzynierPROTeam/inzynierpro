import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class QualificationPathsReadError extends Data.TaggedError('QualificationPathsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toQualificationPathsReadError = wrapCause(QualificationPathsReadError)

export class QualificationPathsWriteError extends Data.TaggedError('QualificationPathsWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toQualificationPathsWriteError = wrapCause(QualificationPathsWriteError)
