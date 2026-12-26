import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  directBasisReference,
  topicReference,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  referenceCheckVerifications,
  referenceChecks,
} from '~backend/database/tables/editorial-work.js'
import { questionReferences } from '~backend/database/tables/learning-content.js'
import {
  documentEditions,
  documentSectionContents,
  pathDocuments,
  referenceDocuments,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

const checkedEdition = documentEditions.as('checked_edition')

const checkedSection = documentSectionContents.as('checked_section')

const references = questionReferences.as('r')

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const assigned = pathDocuments.as('pd')

const sections = documentSectionContents.as('s')

const referenceColumns = {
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
}

const excerptSection = Table.select({
  revisionId: Table.expression(
    Schema.String,
  )`COALESCE(${references.writtenRevisionId}, ${references.oralRevisionId})`,
  referencePosition: references.position,
  ...sections.pick('address', 'parentAddress', 'title', 'marker', 'status', 'content'),
})

export const makeQuestionReferenceReadStatements = (
  sql: SqlClient.SqlClient,
  revisionColumn: 'writtenRevisionId' | 'oralRevisionId',
) => {
  const RevisionRequest = Schema.Struct({
    pathId: QualificationPathId,
    revisionIds: Schema.NonEmptyArray(Schema.Union([QuestionRevisionId, OralRevisionId])),
  })

  const verificationEdition = sql`
    COALESCE((
      SELECT ${referenceChecks.toEditionId}
      FROM ${referenceChecks}
      JOIN ${referenceCheckVerifications} ON ${referenceCheckVerifications.itemId} = ${referenceChecks.itemId}
      JOIN ${checkedSection} ON ${checkedSection.editionId} = ${referenceChecks.toEditionId}
        AND ${checkedSection.address} = ${references.address}
      JOIN ${checkedEdition} ON ${checkedEdition.id} = ${referenceChecks.toEditionId}
      WHERE ${referenceChecks.revisionId} = ${references[revisionColumn]}
        AND ${checkedEdition.documentId} = ${references.documentId}
        AND ${references.isCritical}
        AND ${references.kind} <> ${topicReference}
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(${referenceChecks.fragments}) AS fragment
          WHERE fragment ->> 'beforeAddress' = ${references.address}
            AND fragment ->> 'afterAddress' = ${references.address}
        )
      ORDER BY ${referenceCheckVerifications.createdAt} DESC, ${referenceCheckVerifications.itemId} DESC
      LIMIT 1
    ), ${references.verifiedEditionId})
  `

  const applicableEdition = sql`COALESCE(${verificationEdition}, ${documents.currentEditionId})`

  const referenceRecord = Table.select({
    revisionId: Table.expression(Schema.String)`${references[revisionColumn]}`,
    ...referenceColumns,
    historicalEditionId: Table.expression(
      Schema.OptionFromNullOr(DocumentEditionId),
    )`${verificationEdition}`,
  })

  return {
    findReferences: SqlSchema.findAll({
      Request: RevisionRequest,
      Result: referenceRecord.Result,
      execute: ({ pathId, revisionIds }) => sql`
        SELECT ${referenceRecord.columns}
        FROM ${references}
        JOIN ${documents} ON ${documents.id} = ${references.documentId}
        LEFT JOIN ${editions} ON ${editions.id} = ${applicableEdition}
          AND ${editions.publishedAt} IS NOT NULL
        LEFT JOIN ${assigned} ON ${assigned.qualificationPathId} = ${pathId}
          AND ${assigned.documentId} = ${references.documentId}
        WHERE ${references[revisionColumn]} IN ${sql.in(revisionIds)}
        ORDER BY ${references[revisionColumn]}, ${references.position}
      `,
    }),
    findExcerptSections: SqlSchema.findAll({
      Request: RevisionRequest,
      Result: excerptSection.Result,
      execute: ({ revisionIds }) => sql`
        SELECT ${excerptSection.columns}
        FROM ${references}
        JOIN ${documents} ON ${documents.id} = ${references.documentId}
        JOIN ${editions} ON ${editions.id} = ${applicableEdition}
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
        WHERE ${references[revisionColumn]} IN ${sql.in(revisionIds)}
          AND ${references.kind} = ${directBasisReference}
        ORDER BY ${references[revisionColumn]}, ${references.position}, ${sections.position}
      `,
    }),
  }
}
