import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class QualificationPathsReadError extends Data.TaggedError('QualificationPathsReadError')<{
  readonly cause: StorageFailure
}> {}

export const toQualificationPathsReadError = wrapCause(QualificationPathsReadError)

export class QualificationPathsWriteError extends Data.TaggedError('QualificationPathsWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toQualificationPathsWriteError = wrapCause(QualificationPathsWriteError)
