import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  fragmentImpactDecisions,
  referenceCheckVerifications,
  referenceChecks,
  workItems,
  workTargets,
} from '~backend/database/tables/editorial-work.js'
import { advisoryLockKey } from '~backend/runtime/database/AdvisoryLock.js'
import * as Table from '~backend/runtime/database/Table.js'

const check = Table.select(
  referenceChecks.pick(
    'itemId',
    'fromEditionId',
    'toEditionId',
    'questionKind',
    'questionId',
    'revisionId',
    'fragments',
  ),
)

const activeChecks = Schema.Struct({
  fromEditionId: DocumentEditionId,
  toEditionId: DocumentEditionId,
  statuses: Schema.Array(WorkStatus),
})

export const makeReferenceCheckWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockActiveCheckTargets: SqlSchema.void({
    Request: activeChecks,
    execute: ({ fromEditionId, toEditionId, statuses }) => sql`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${advisoryLockKey('work-target')} || target_id::text, 0)
      )
      FROM (
        SELECT DISTINCT ${workTargets.targetId}
        FROM ${referenceChecks}
        JOIN ${workItems} ON ${workItems.id} = ${referenceChecks.itemId}
        JOIN ${workTargets} ON ${workTargets.itemId} = ${referenceChecks.itemId}
        WHERE ${referenceChecks.fromEditionId} = ${fromEditionId}
          AND ${referenceChecks.toEditionId} = ${toEditionId}
          AND ${workItems.status} IN ${sql.in(statuses)}
      ) AS locked
      ORDER BY target_id
    `,
  }),
  lockActiveChecks: SqlSchema.findAll({
    Request: activeChecks,
    Result: check.Result,
    execute: ({ fromEditionId, toEditionId, statuses }) => sql`
      SELECT ${check.columns}
      FROM ${referenceChecks}
      JOIN ${workItems} ON ${workItems.id} = ${referenceChecks.itemId}
      WHERE ${referenceChecks.fromEditionId} = ${fromEditionId}
        AND ${referenceChecks.toEditionId} = ${toEditionId}
        AND ${workItems.status} IN ${sql.in(statuses)}
      ORDER BY ${workItems.id}
      FOR NO KEY UPDATE OF ${workItems}
    `,
  }),
  lockActiveChecksOfEdition: SqlSchema.findAll({
    Request: Schema.Struct({
      editionId: DocumentEditionId,
      statuses: Schema.Array(WorkStatus),
    }),
    Result: check.Result,
    execute: ({ editionId, statuses }) => sql`
      SELECT ${check.columns}
      FROM ${referenceChecks}
      JOIN ${workItems} ON ${workItems.id} = ${referenceChecks.itemId}
      WHERE (
          ${referenceChecks.fromEditionId} = ${editionId}
          OR ${referenceChecks.toEditionId} = ${editionId}
        )
        AND ${workItems.status} IN ${sql.in(statuses)}
      ORDER BY ${workItems.id}
      FOR NO KEY UPDATE OF ${workItems}
    `,
  }),
  deleteChecksOfEdition: SqlSchema.void({
    Request: DocumentEditionId,
    execute: editionId => sql`
      DELETE FROM ${referenceChecks}
      WHERE ${referenceChecks.fromEditionId} = ${editionId}
        OR ${referenceChecks.toEditionId} = ${editionId}
    `,
  }),
  updateFragments: SqlSchema.void({
    Request: referenceChecks.updateSchema('itemId', 'fragments'),
    execute: ({ itemId, fragments }) => sql`
      UPDATE ${referenceChecks}
      SET ${Table.names(referenceChecks.fragments)} = ${fragments}
      WHERE ${referenceChecks.itemId} = ${itemId}
    `,
  }),
  addCheck: SqlSchema.void({
    Request: referenceChecks.insertSchema(
      'itemId',
      'fromEditionId',
      'toEditionId',
      'questionKind',
      'questionId',
      'revisionId',
      'fragments',
    ),
    execute: values => sql`INSERT INTO ${referenceChecks} ${sql.insert(values)}`,
  }),
  addDecision: SqlSchema.void({
    Request: fragmentImpactDecisions.insertSchema(
      'itemId',
      'fromEditionId',
      'toEditionId',
      'beforeAddress',
      'afterAddress',
      'authorId',
      'reasoning',
    ),
    execute: values => sql`INSERT INTO ${fragmentImpactDecisions} ${sql.insert(values)}`,
  }),
  addVerification: SqlSchema.void({
    Request: referenceCheckVerifications.insertSchema('itemId', 'authorId', 'reasoning'),
    execute: values => sql`INSERT INTO ${referenceCheckVerifications} ${sql.insert(values)}`,
  }),
})
