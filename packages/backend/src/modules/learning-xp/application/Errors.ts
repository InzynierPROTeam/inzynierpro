import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class XpReadError extends Data.TaggedError('XpReadError')<{
  readonly cause: StorageFailure
}> {}

export const toXpReadError = wrapCause(XpReadError)

export class XpWriteError extends Data.TaggedError('XpWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toXpWriteError = wrapCause(XpWriteError)
