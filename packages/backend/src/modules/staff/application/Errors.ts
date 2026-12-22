import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class StaffReadError extends Data.TaggedError('StaffReadError')<{
  readonly cause: StorageFailure
}> {}

export const toStaffReadError = wrapCause(StaffReadError)

export class StaffWriteError extends Data.TaggedError('StaffWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toStaffWriteError = wrapCause(StaffWriteError)
