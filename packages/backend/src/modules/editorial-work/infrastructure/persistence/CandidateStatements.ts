import { Uuid } from '@inzpro/domain/common/id'
import { CandidateStatus } from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  questionCandidates as c,
  candidateBatches as b,
  candidateEvents as e,
} from '~backend/database/tables/editorial-work.js'
import * as Table from '~backend/runtime/database/Table.js'

const receipt = Table.select(c.pick('id', 'batchId', 'status'))

const added = Table.select(b.pick('id'))

export const makeCandidateStatements = (sql: SqlClient.SqlClient) => ({
  batch: SqlSchema.findOne({
    Request: b.insertSchema('origin', 'label', 'description', 'catalogue'),
    Result: added.Result,
    execute: row => sql`INSERT INTO ${b} ${sql.insert(row)} RETURNING ${added.columns}`,
  }),
  add: SqlSchema.findOne({
    Request: c.insertSchema('batchId', 'kind', 'question', 'metadata', 'origin', 'externalId'),
    Result: receipt.Result,
    execute: row => sql`INSERT INTO ${c} ${sql.insert(row)} RETURNING ${receipt.columns}`,
  }),
  event: SqlSchema.void({
    Request: e.insertSchema('candidateId', 'actorId', 'status', 'reason', 'note'),
    execute: row => sql`INSERT INTO ${e} ${sql.insert(row)}`,
  }),
  decide: SqlSchema.findOneOption({
    Request: Schema.Struct({
      id: Uuid,
      status: CandidateStatus,
      sources: Schema.Array(CandidateStatus),
    }),
    Result: receipt.Result,
    execute: ({ id, status, sources }) => sql`UPDATE ${c}
      SET status = ${status}
      WHERE ${c.id} = ${id}
        AND ${c.status} IN ${sql.in(sources)}
      RETURNING ${receipt.columns}`,
  }),
})
