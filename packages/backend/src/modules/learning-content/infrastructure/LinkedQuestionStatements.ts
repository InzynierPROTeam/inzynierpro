import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestions,
  oralRevisions,
  pathOralQuestions,
  pathQuestions,
  questionReferences,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { documentSectionContents } from '~backend/database/tables/sources.js'
import { UnitQuestionCount } from '~backend/modules/learning-content/domain/LinkedQuestionModel.js'

const writtenAssignments = pathQuestions.as('pq')

const oralAssignments = pathOralQuestions.as('pq')

const written = writtenQuestions.as('q')

const oral = oralQuestions.as('q')

const writtenCurrent = questionRevisions.as('r')

const oralCurrent = oralRevisions.as('r')

const references = questionReferences.as('qr')

const sections = documentSectionContents.as('s')

const linkedWritten = Table.select({ questionId: written.id, body: writtenCurrent.body })

const linkedOral = Table.select({ questionId: oral.id, body: oralCurrent.body })

const Document = Schema.Struct({
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
})

export const makeLinkedQuestionStatements = (sql: SqlClient.SqlClient) => {
  const linkedReference = (
    documentId: string,
    revision: Statement.Fragment,
    unitAddress: Statement.Fragment,
  ) => sql`
    EXISTS (
      SELECT 1
      FROM ${references}
      WHERE ${revision}
        AND ${references.documentId} = ${documentId}
        AND (
          ${references.address} = ${unitAddress}
          OR starts_with(${references.address}, ${unitAddress} || '/')
        )
    )
  `

  const writtenQuestionsOfUnit = (
    { pathId, documentId }: typeof Document.Encoded,
    unitAddress: Statement.Fragment,
  ) => sql`
    FROM ${writtenAssignments}
    JOIN ${written} ON ${written.id} = ${writtenAssignments.questionId}
    JOIN ${writtenCurrent} ON ${writtenCurrent.id} = ${written.currentRevisionId}
      AND ${writtenCurrent.publishedAt} IS NOT NULL
      AND ${writtenCurrent.withdrawnAt} IS NULL
    WHERE ${writtenAssignments.qualificationPathId} = ${pathId}
      AND ${linkedReference(documentId, sql`${references.writtenRevisionId} = ${writtenCurrent.id}`, unitAddress)}
  `

  const oralQuestionsOfUnit = (
    { pathId, documentId }: typeof Document.Encoded,
    unitAddress: Statement.Fragment,
  ) => sql`
    FROM ${oralAssignments}
    JOIN ${oral} ON ${oral.id} = ${oralAssignments.questionId}
    JOIN ${oralCurrent} ON ${oralCurrent.id} = ${oral.currentRevisionId}
      AND ${oralCurrent.publishedAt} IS NOT NULL
      AND ${oralCurrent.withdrawnAt} IS NULL
    WHERE ${oralAssignments.qualificationPathId} = ${pathId}
      AND ${linkedReference(documentId, sql`${references.oralRevisionId} = ${oralCurrent.id}`, unitAddress)}
  `

  return {
    findUnitQuestionCounts: SqlSchema.findAll({
      Request: Schema.Struct({
        ...Document.fields,
        editionId: DocumentEditionId,
        includesWritten: Schema.Boolean,
        includesOral: Schema.Boolean,
      }),
      Result: UnitQuestionCount,
      execute: ({ editionId, includesWritten, includesOral, ...document }) => sql`
        SELECT *
        FROM (
          SELECT ${sections.address},
            CASE WHEN ${includesWritten} THEN (SELECT COUNT(*) ${writtenQuestionsOfUnit(document, sections.address)}) ELSE 0 END::integer AS written_question_count,
            CASE WHEN ${includesOral} THEN (SELECT COUNT(*) ${oralQuestionsOfUnit(document, sections.address)}) ELSE 0 END::integer AS oral_question_count
          FROM ${sections}
          WHERE ${sections.editionId} = ${editionId}
        ) counts
        WHERE written_question_count + oral_question_count > 0
        ORDER BY address
      `,
    }),
    paginateWritten: cursorQuery(sql, {
      Request: Schema.Struct({ ...Document.fields, address: DocumentSectionAddress }),
      Result: linkedWritten.Result,
      key: Schema.Struct({ questionId: WrittenQuestionId }),
      order: [['questionId', written.id, 'asc']],
      rows: ({ address, ...document }, window) => sql`
        SELECT ${linkedWritten.columns}
        ${writtenQuestionsOfUnit(document, sql`${address}`)}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateOral: cursorQuery(sql, {
      Request: Schema.Struct({ ...Document.fields, address: DocumentSectionAddress }),
      Result: linkedOral.Result,
      key: Schema.Struct({ questionId: OralQuestionId }),
      order: [['questionId', oral.id, 'asc']],
      rows: ({ address, ...document }, window) => sql`
        SELECT ${linkedOral.columns}
        ${oralQuestionsOfUnit(document, sql`${address}`)}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
  }
}
