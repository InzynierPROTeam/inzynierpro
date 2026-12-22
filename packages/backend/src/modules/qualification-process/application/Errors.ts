import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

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
