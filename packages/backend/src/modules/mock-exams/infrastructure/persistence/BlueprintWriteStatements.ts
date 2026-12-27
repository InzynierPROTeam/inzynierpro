import { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  examBlueprintPaths,
  examBlueprintSectionDocuments,
  examBlueprintSections,
  examBlueprintVersions,
  examBlueprints,
} from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

export const makeBlueprintWriteStatements = (sql: SqlClient.SqlClient) => ({
  reserveBlueprintId: SqlSchema.findOne({
    Request: Schema.Void,
    Result: Schema.Struct({ id: ExamBlueprintId }),
    execute: () => sql`SELECT uuidv7() AS id`,
  }),
  createBlueprint: SqlSchema.void({
    Request: examBlueprints.insertSchema('id'),
    execute: values => sql`
      INSERT INTO ${examBlueprints} ${sql.insert(values)}
      ON CONFLICT DO NOTHING
    `,
  }),
  lockBlueprint: SqlSchema.void({
    Request: ExamBlueprintId,
    execute: blueprintId => sql`
      SELECT ${examBlueprints.id}
      FROM ${examBlueprints}
      WHERE ${examBlueprints.id} = ${blueprintId}
      LIMIT 1
      FOR NO KEY UPDATE
    `,
  }),
  addVersion: SqlSchema.void({
    Request: examBlueprintVersions.insertSchema(
      'blueprintId',
      'version',
      'durationMinutes',
      'passThreshold',
    ),
    execute: values => sql`INSERT INTO ${examBlueprintVersions} ${sql.insert(values)}`,
  }),
  addSections: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      examBlueprintSections.insertSchema(
        'blueprintId',
        'version',
        'position',
        'name',
        'questionCount',
      ),
    ),
    execute: rows => sql`INSERT INTO ${examBlueprintSections} ${sql.insert(rows)}`,
  }),
  addSectionDocuments: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      examBlueprintSectionDocuments.insertSchema(
        'blueprintId',
        'version',
        'sectionPosition',
        'documentId',
      ),
    ),
    execute: rows => sql`INSERT INTO ${examBlueprintSectionDocuments} ${sql.insert(rows)}`,
  }),
  assignBlueprint: SqlSchema.void({
    Request: examBlueprintPaths.insertSchema('qualificationPathId', 'blueprintId'),
    execute: values => sql`
      INSERT INTO ${examBlueprintPaths} ${sql.insert(values)}
      ON CONFLICT (${Table.names(examBlueprintPaths.qualificationPathId)}) DO UPDATE
      SET ${Table.assignExcluded(examBlueprintPaths.blueprintId)}
    `,
  }),
})
