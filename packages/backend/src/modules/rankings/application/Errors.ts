import { Data } from 'effect'
import type { StorageFailure } from '~backend/runtime/StorageFailure.js'
import { wrapCause } from '~backend/runtime/WrapCause.js'

export class RankingReadError extends Data.TaggedError('RankingReadError')<{
  readonly cause: StorageFailure
}> {}

export const toRankingReadError = wrapCause(RankingReadError)
