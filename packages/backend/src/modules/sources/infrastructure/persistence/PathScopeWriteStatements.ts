import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathDocuments,
  pathScopeDocuments,
  pathScopeVersions,
  pathScopeVersionSessions,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

const registered = Table.select(pathDocuments.pick('documentId'))

const createdVersion = Table.select(pathScopeVersions.pick('id'))

export const makePathScopeWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockVersions: SqlSchema.void({
    Request: QualificationPathId,
    execute: pathId => sql`
      SELECT 1
      FROM ${pathScopeVersions}
      WHERE ${pathScopeVersions.qualificationPathId} = ${pathId}
      FOR UPDATE
    `,
  }),
  registerDocuments: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(pathDocuments.insertSchema('qualificationPathId', 'documentId')),
    Result: registered.Result,
    execute: rows => sql`
      INSERT INTO ${pathDocuments} ${sql.insert(rows)}
      ON CONFLICT DO NOTHING
      RETURNING ${registered.columns}
    `,
  }),
  createVersion: SqlSchema.findOne({
    Request: pathScopeVersions.insertSchema(
      'qualificationPathId',
      'label',
      'actsLabel',
      'standardsLabel',
      'previousVersionId',
    ),
    Result: createdVersion.Result,
    execute: ({ qualificationPathId, label, actsLabel, standardsLabel, previousVersionId }) => sql`
      INSERT INTO ${pathScopeVersions} (${Table.names(
        pathScopeVersions.qualificationPathId,
        pathScopeVersions.version,
        pathScopeVersions.label,
        pathScopeVersions.actsLabel,
        pathScopeVersions.standardsLabel,
        pathScopeVersions.previousVersionId,
      )})
      SELECT ${qualificationPathId}, COALESCE(MAX(${pathScopeVersions.version}), 0) + 1, ${label},
        ${actsLabel}, ${standardsLabel}, ${previousVersionId}
      FROM ${pathScopeVersions}
      WHERE ${pathScopeVersions.qualificationPathId} = ${qualificationPathId}
      RETURNING ${createdVersion.columns}
    `,
  }),
  addVersionSessions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      pathScopeVersionSessions.insertSchema('scopeVersionId', 'examSessionId', 'listKind'),
    ),
    execute: rows => sql`INSERT INTO ${pathScopeVersionSessions} ${sql.insert(rows)}`,
  }),
  addVersionDocuments: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      pathScopeDocuments.insertSchema(
        'scopeVersionId',
        'qualificationPathId',
        'documentId',
        'editionId',
        'position',
        'depth',
        'partialScope',
        'coveredUnits',
      ),
    ),
    execute: rows => sql`INSERT INTO ${pathScopeDocuments} ${sql.insert(rows)}`,
  }),
  reorderDocuments: SqlSchema.void({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      documentIds: Schema.Array(ReferenceDocumentId),
    }),
    execute: ({ pathId, documentIds }) => sql`
      WITH ordered AS (
        SELECT ${pathScopeDocuments.scopeVersionId}, ${pathScopeDocuments.documentId},
          row_number() OVER (
            PARTITION BY ${pathScopeDocuments.scopeVersionId}
            ORDER BY array_position(${documentIds}::uuid[], ${pathScopeDocuments.documentId})
          ) AS place
        FROM ${pathScopeDocuments}
        WHERE ${pathScopeDocuments.qualificationPathId} = ${pathId}
      )
      UPDATE ${pathScopeDocuments}
      SET ${Table.names(pathScopeDocuments.position)} = ordered.place
      FROM ordered
      WHERE ${pathScopeDocuments.scopeVersionId} = ordered.scope_version_id
        AND ${pathScopeDocuments.documentId} = ordered.document_id
    `,
  }),
})
