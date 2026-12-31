import { Uuid } from '@inzpro/domain/common/id'
import { Effect } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { questionRevisions } from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const history = Table.select(questionRevisions.pick('reviewHistory'))

export const reviewHistoryStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return {
    findWrittenReviewHistory: SqlSchema.findOne({
      Request: Uuid,
      Result: history.Result,
      execute: revisionId => sql`
        SELECT ${history.columns}
        FROM ${questionRevisions}
        WHERE ${questionRevisions.id} = ${revisionId}
      `,
    }),
  }
})
