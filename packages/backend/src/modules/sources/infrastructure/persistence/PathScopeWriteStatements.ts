import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { pathScopeDocuments, pathScopeVersions } from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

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
