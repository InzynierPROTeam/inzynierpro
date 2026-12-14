import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { directBasisReference } from '@inzpro/domain/modules/learning-content/question-reference'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
import {
  documentEditions,
  documentSectionContents,
  pathDocuments,
  questionReferences,
  referenceDocuments,
} from '~api/database/tables/learning-content.js'

const references = questionReferences.as('r')

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const assigned = pathDocuments.as('pd')

const sections = documentSectionContents.as('s')

const referenceRecord = Table.select({
  position: references.position,
  documentCode: documents.code,
  documentAbbreviation: documents.abbreviation,
  documentTitle: documents.title,
  address: references.address,
  page: references.pdfPage,
  kind: references.kind,
  isCritical: references.isCritical,
  isLinked: Table.expression(Schema.Boolean)`
    ${assigned.documentId} IS NOT NULL
    AND ${editions.id} IS NOT NULL
    AND CASE
      WHEN ${references.address} IS NOT NULL THEN ${editions.availability} = 'full_content' AND EXISTS (
        SELECT 1
        FROM ${sections}
        WHERE ${sections.editionId} = ${editions.id}
          AND ${sections.address} = ${references.address}
      )
      WHEN ${references.pdfPage} IS NOT NULL THEN ${editions.availability} = 'pdf_only'
      ELSE true
    END
  `,
})

const excerptSection = Table.select({
  referencePosition: references.position,
  ...sections.pick('address', 'parentAddress', 'title', 'marker', 'status', 'content'),
})

export const makeQuestionReferenceStatements = (
  sql: SqlClient.SqlClient,
  revisionColumn: 'writtenRevisionId' | 'oralRevisionId',
) => {
  const RevisionRequest = Schema.Struct({
    pathId: QualificationPathId,
    revisionId: Schema.Union([QuestionRevisionId, OralRevisionId]),
  })

  return {
    findReferences: SqlSchema.findAll({
      Request: RevisionRequest,
      Result: referenceRecord.Result,
      execute: ({ pathId, revisionId }) => sql`
        SELECT ${referenceRecord.columns}
        FROM ${references}
        JOIN ${documents} ON ${documents.id} = ${references.documentId}
        LEFT JOIN ${editions} ON ${editions.id} = ${documents.currentEditionId}
          AND ${editions.publishedAt} IS NOT NULL
        LEFT JOIN ${assigned} ON ${assigned.qualificationPathId} = ${pathId}
          AND ${assigned.documentId} = ${references.documentId}
        WHERE ${references[revisionColumn]} = ${revisionId}
        ORDER BY ${references.position}
      `,
    }),
    findExcerptSections: SqlSchema.findAll({
      Request: RevisionRequest,
      Result: excerptSection.Result,
      execute: ({ revisionId }) => sql`
        SELECT ${excerptSection.columns}
        FROM ${references}
        JOIN ${documents} ON ${documents.id} = ${references.documentId}
        JOIN ${editions} ON ${editions.id} = ${documents.currentEditionId}
          AND ${editions.publishedAt} IS NOT NULL
          AND ${editions.availability} = 'full_content'
        JOIN ${sections} ON ${sections.editionId} = ${editions.id}
          AND (
            ${sections.address} = ${references.address}
            OR starts_with(${sections.address}, ${references.address} || '/')
            OR starts_with(${references.address}, ${sections.address} || '/')
            OR (
              strpos(${references.address}, '/') > 0
              AND starts_with(${sections.address}, regexp_replace(${references.address}, '/[^/]+$', '') || '/')
            )
            OR starts_with(${references.address}, ${sections.parentAddress} || '/')
          )
        WHERE ${references[revisionColumn]} = ${revisionId}
          AND ${references.kind} = ${directBasisReference}
        ORDER BY ${references.position}, ${sections.position}
      `,
    }),
  }
}
