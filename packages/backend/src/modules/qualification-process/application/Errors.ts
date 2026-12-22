import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class QualificationProcessReadError extends Data.TaggedError(
  'QualificationProcessReadError',
)<{
  readonly cause: StorageFailure
}> {}

export const toQualificationProcessReadError = wrapCause(QualificationProcessReadError)

export class QualificationProcessWriteError extends Data.TaggedError(
  'QualificationProcessWriteError',
)<{
  readonly cause: StorageFailure
}> {}

export const toQualificationProcessWriteError = wrapCause(QualificationProcessWriteError)
