import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class XpReadError extends Data.TaggedError('XpReadError')<{
  readonly cause: StorageFailure
}> {}

export const toXpReadError = wrapCause(XpReadError)

export class XpWriteError extends Data.TaggedError('XpWriteError')<{
  readonly cause: StorageFailure
}> {}

export const toXpWriteError = wrapCause(XpWriteError)
