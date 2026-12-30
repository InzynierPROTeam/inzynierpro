import { Uuid } from '@inzpro/domain/common/id'
import { CandidateStatus } from '@inzpro/domain/modules/candidates/candidate'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { workItems, oralCategoryApprovals } from '~backend/database/tables/editorial-work.js'
import {
  questionCandidates as c,
  candidateBatches as b,
  candidateEvents as e,
} from '~backend/database/tables/editorial-work.js'
import * as Table from '~backend/runtime/database/Table.js'

const receipt = Table.select(c.pick('id', 'batchId', 'status'))

const added = Table.select(b.pick('id'))

export const makeCandidateStatements = (sql: SqlClient.SqlClient) => ({
  lockReview: SqlSchema.void({
    Request: Uuid,
    execute: id => sql`SELECT pg_advisory_xact_lock(hashtextextended(${`oral-review:${id}`},0))`,
  }),
  saveProposal: SqlSchema.void({
    Request: Schema.Struct({ id: WorkItemId, proposal: Schema.fromJsonString(Schema.JsonObject) }),
    execute: ({ id, proposal }) => sql`
      UPDATE ${workItems}
      SET ${Table.names(workItems.categoryProposal)} = ${proposal}::jsonb
      WHERE ${workItems.id} = ${id}`,
  }),
  approve: SqlSchema.void({
    Request: oralCategoryApprovals.insertSchema('sourceId', 'mappings', 'approvedBy'),
    execute: row => sql`INSERT INTO ${oralCategoryApprovals} ${sql.insert(row)}`,
  }),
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
