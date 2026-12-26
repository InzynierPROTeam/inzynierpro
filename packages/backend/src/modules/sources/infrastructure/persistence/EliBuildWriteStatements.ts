import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId, EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  eliBuildInstructions,
  eliBuilds,
  eliBuildWarnings,
} from '~backend/database/tables/sources.js'

const changedWarningFields = ['handled', 'address', 'resolutionAddress'] as const

export const makeEliBuildWriteStatements = (sql: SqlClient.SqlClient) => ({
  create: SqlSchema.findOne({
    Request: eliBuilds.insertSchema('identifier', 'amendments', 'actorId'),
    Result: Schema.Struct({ id: EliBuildId }),
    execute: values => sql`
      INSERT INTO ${eliBuilds} ${sql.insert(values)}
      RETURNING ${eliBuilds.id}
    `,
  }),
  complete: SqlSchema.void({
    Request: Schema.Struct({
      id: EliBuildId,
      ...eliBuilds.updateSchema('editionId', 'report', 'failureReason').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${eliBuilds}
      SET ${sql.update(values)}
      WHERE ${eliBuilds.id} = ${id}
    `,
  }),
  recordFailure: SqlSchema.void({
    Request: Schema.Struct({
      id: EliBuildId,
      ...eliBuilds.updateSchema('failureReason').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${eliBuilds}
      SET ${sql.update(values)}
      WHERE ${eliBuilds.id} = ${id}
        AND ${eliBuilds.editionId} IS NULL
    `,
  }),
  addWarnings: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      eliBuildWarnings.insertSchema(
        'buildId',
        'position',
        'kind',
        'reason',
        'instruction',
        'address',
        'handled',
        'resolutionAddress',
      ),
    ),
    execute: rows => sql`INSERT INTO ${eliBuildWarnings} ${sql.insert(rows)}`,
  }),
  addInstructions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      eliBuildInstructions.insertSchema(
        'buildId',
        'position',
        'identifier',
        'article',
        'point',
        'instruction',
        'address',
      ),
    ),
    execute: rows => sql`INSERT INTO ${eliBuildInstructions} ${sql.insert(rows)}`,
  }),
  removeEditionBuilds: SqlSchema.void({
    Request: DocumentEditionId,
    execute: editionId => sql`
      DELETE FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${editionId}
    `,
  }),
  updateWarning: SqlSchema.void({
    Request: Schema.Struct({
      buildId: EliBuildId,
      position: EliWarningIndex,
      ...eliBuildWarnings.updateSchema(...changedWarningFields).fields,
    }),
    execute: ({ buildId, position, ...changes }) => sql`
      UPDATE ${eliBuildWarnings}
      SET ${sql.update(changes)}
      WHERE ${eliBuildWarnings.buildId} = ${buildId}
        AND ${eliBuildWarnings.position} = ${position}
    `,
  }),
})
