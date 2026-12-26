import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { directBasisReference } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { ExamSectionName } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathQuestions,
  questionReferences,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  examBlueprintPaths,
  examBlueprintSectionDocuments,
  examBlueprintSections,
  examBlueprintVersions,
} from '~backend/database/tables/mock-exams.js'

const QuestionRow = Schema.Struct({
  questionId: WrittenQuestionId,
  documentId: ReferenceDocumentId,
  assigned: Schema.Boolean,
  essential: Schema.Array(DocumentSectionAddress),
})

const SectionRow = Schema.Struct({
  name: ExamSectionName,
  questionCount: Schema.Int,
  documentIds: Schema.Array(ReferenceDocumentId),
})

export const makeSyllabusImpactReadStatements = (sql: SqlClient.SqlClient) => ({
  findQuestions: SqlSchema.findAll({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      documentIds: Schema.NonEmptyArray(ReferenceDocumentId),
    }),
    Result: QuestionRow,
    execute: ({ pathId, documentIds }) => sql`
      SELECT ${writtenQuestions.id} AS question_id, ${writtenQuestions.documentId},
        EXISTS (
          SELECT 1
          FROM ${pathQuestions}
          WHERE ${pathQuestions.questionId} = ${writtenQuestions.id}
            AND ${pathQuestions.qualificationPathId} = ${pathId}
        ) AS assigned,
        ARRAY(
          SELECT ${questionReferences.address}
          FROM ${questionReferences}
          WHERE ${questionReferences.writtenRevisionId} = ${questionRevisions.id}
            AND ${questionReferences.documentId} = ${writtenQuestions.documentId}
            AND ${questionReferences.kind} = ${directBasisReference}
            AND ${questionReferences.address} IS NOT NULL
          ORDER BY ${questionReferences.position}
        ) AS essential
      FROM ${writtenQuestions}
      JOIN ${questionRevisions} ON ${questionRevisions.id} = ${writtenQuestions.currentRevisionId}
      WHERE ${writtenQuestions.documentId} IN ${sql.in(documentIds)}
        AND ${questionRevisions.publishedAt} IS NOT NULL
        AND ${questionRevisions.withdrawnAt} IS NULL
      ORDER BY ${writtenQuestions.id}
    `,
  }),
  findBlueprintSections: SqlSchema.findAll({
    Request: QualificationPathId,
    Result: SectionRow,
    execute: pathId => sql`
      SELECT ${examBlueprintSections.name}, ${examBlueprintSections.questionCount},
        ARRAY(
          SELECT ${examBlueprintSectionDocuments.documentId}
          FROM ${examBlueprintSectionDocuments}
          WHERE ${examBlueprintSectionDocuments.blueprintId} = ${examBlueprintSections.blueprintId}
            AND ${examBlueprintSectionDocuments.version} = ${examBlueprintSections.version}
            AND ${examBlueprintSectionDocuments.sectionPosition} = ${examBlueprintSections.position}
        ) AS document_ids
      FROM ${examBlueprintPaths}
      JOIN ${examBlueprintSections}
        ON ${examBlueprintSections.blueprintId} = ${examBlueprintPaths.blueprintId}
      WHERE ${examBlueprintPaths.qualificationPathId} = ${pathId}
        AND ${examBlueprintSections.version} = (
          SELECT MAX(${examBlueprintVersions.version})
          FROM ${examBlueprintVersions}
          WHERE ${examBlueprintVersions.blueprintId} = ${examBlueprintPaths.blueprintId}
        )
      ORDER BY ${examBlueprintSections.position}
    `,
  }),
})
