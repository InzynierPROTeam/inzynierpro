import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class StreakReadError extends Data.TaggedError('StreakReadError')<{
  readonly cause: StorageFailure
}> {}

export const toStreakReadError = wrapCause(StreakReadError)

export class StreakWriteError extends Data.TaggedError('StreakWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toStreakWriteError = wrapCause(StreakWriteError)
