import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class StaffReadError extends Data.TaggedError('StaffReadError')<{
  readonly cause: StorageFailure
}> {}

export const toStaffReadError = wrapCause(StaffReadError)

export class StaffWriteError extends Data.TaggedError('StaffWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toStaffWriteError = wrapCause(StaffWriteError)
