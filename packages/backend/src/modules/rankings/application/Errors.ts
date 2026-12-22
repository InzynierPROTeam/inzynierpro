import { Data } from 'effect'
import type { StorageFailure } from '~api/lib/storage-failure.js'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class RankingReadError extends Data.TaggedError('RankingReadError')<{
  readonly cause: StorageFailure
}> {}

export const toRankingReadError = wrapCause(RankingReadError)
