import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { availableWrittenQuestions } from '~backend/database/tables/learning-content.js'
import {
  examBlueprintPaths,
  examBlueprintSectionDocuments,
  examBlueprintSections,
  examBlueprints,
} from '~backend/database/tables/mock-exams.js'
import { pathScopeDocuments, referenceDocuments } from '~backend/database/tables/sources.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const blueprints = examBlueprints.as('b')

const sections = examBlueprintSections.as('s')

const sectionDocuments = examBlueprintSectionDocuments.as('sd')

const scopeDocuments = pathScopeDocuments.as('scope')

const documents = referenceDocuments.as('d')

const available = availableWrittenQuestions.as('aq')

const blueprint = Table.select(blueprints.pick('id'))

const assignment = Table.select(examBlueprintPaths.pick('blueprintId', 'qualificationPathId'))

const scopeDocument = Table.select({
  pathId: scopeDocuments.qualificationPathId,
  documentId: documents.id,
  title: documents.title,
})

const sectionAvailability = Table.select({
  ...sections.pick('position'),
  availableQuestionCount: Table.expression(
    QuestionCount,
  )`COUNT(DISTINCT ${available.questionId})::integer`,
})

export const makeBlueprintCatalogueReadStatements = (sql: SqlClient.SqlClient) => ({
  paginateBlueprints: offsetQuery(sql, {
    Request: Schema.Void,
    Result: blueprint.Result,
    sort: {
      columns: { createdAt: blueprints.createdAt },
      defaultColumn: 'createdAt',
      uniqueColumn: blueprints.id,
    },
    rows: () => sql`
      SELECT ${blueprint.columns}
      FROM ${blueprints}
    `,
  }),
  findBlueprint: SqlSchema.findOneOption({
    Request: ExamBlueprintId,
    Result: blueprint.Result,
    execute: id => sql`
      SELECT ${blueprint.columns}
      FROM ${blueprints}
      WHERE ${blueprints.id} = ${id}
      LIMIT 1
    `,
  }),
  findAssignments: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(ExamBlueprintId),
    Result: assignment.Result,
    execute: blueprintIds => sql`
      SELECT ${assignment.columns}
      FROM ${examBlueprintPaths}
      WHERE ${examBlueprintPaths.blueprintId} IN ${sql.in(blueprintIds)}
      ORDER BY ${examBlueprintPaths.qualificationPathId}
    `,
  }),
  findScopeDocuments: SqlSchema.findAll({
    Request: Schema.Array(QualificationPathId),
    Result: scopeDocument.Result,
    execute: pathIds => sql`
      SELECT ${scopeDocument.columns}
      FROM unnest(${pathIds}::uuid[]) AS chosen(path_id)
      CROSS JOIN LATERAL current_scope_documents(chosen.path_id) AS scope
      JOIN ${documents} ON ${documents.id} = ${scopeDocuments.documentId}
      ORDER BY ${scopeDocuments.qualificationPathId}, ${documents.title}, ${documents.id}
    `,
  }),
  findPathAvailability: SqlSchema.findAll({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      blueprintId: ExamBlueprintId,
      version: ExamBlueprintVersion,
    }),
    Result: sectionAvailability.Result,
    execute: ({ pathId, blueprintId, version }) => sql`
      SELECT ${sectionAvailability.columns}
      FROM ${sections}
      LEFT JOIN ${sectionDocuments} ON ${sectionDocuments.blueprintId} = ${sections.blueprintId}
        AND ${sectionDocuments.version} = ${sections.version}
        AND ${sectionDocuments.sectionPosition} = ${sections.position}
        AND ${sectionDocuments.documentId} IN (
          SELECT document_id FROM current_scope_documents(${pathId})
        )
      LEFT JOIN ${available} ON ${available.qualificationPathId} = ${pathId}
        AND ${available.documentId} = ${sectionDocuments.documentId}
      WHERE ${sections.blueprintId} = ${blueprintId}
        AND ${sections.version} = ${version}
      GROUP BY ${sections.position}
      ORDER BY ${sections.position}
    `,
  }),
})
