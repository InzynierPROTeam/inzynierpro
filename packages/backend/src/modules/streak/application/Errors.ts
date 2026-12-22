import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class StreakReadError extends Data.TaggedError('StreakReadError')<{
  readonly cause: StorageFailure
}> {}

export const toStreakReadError = wrapCause(StreakReadError)

export class StreakWriteError extends Data.TaggedError('StreakWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toStreakWriteError = wrapCause(StreakWriteError)
