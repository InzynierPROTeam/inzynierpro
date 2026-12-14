import { Data, type Schema } from 'effect'
import type { SqlError } from 'effect/sql'
import { wrapCause } from '~api/lib/wrap-cause.js'

export class RankingReadError extends Data.TaggedError('RankingReadError')<{
  readonly cause: SqlError.SqlError | Schema.SchemaError
}> {}

export const toRankingReadError = wrapCause(RankingReadError)
