import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { questionReferences } from '~backend/database/tables/learning-content.js'
import {
  documentEditions,
  documentSectionContents,
  referenceDocuments,
} from '~backend/database/tables/sources.js'
import { contentAssets } from '~backend/database/tables/storage.js'

const references = questionReferences.as('r')

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const pdf = contentAssets.as('pdf')

const sections = documentSectionContents.as('s')

const essentialReference = Table.select({
  position: references.position,
  currentEditionId: Table.nullable(editions.id),
  isCitedInCurrentEdition: Table.expression(Schema.Boolean)`
    (
      ${editions.id} IS NOT NULL
      AND (
        ${references.address} IS NULL
        OR EXISTS (
          SELECT 1
          FROM ${sections}
          WHERE ${sections.editionId} = ${editions.id}
            AND ${sections.address} = ${references.address}
        )
      )
      AND (
        ${references.pdfPage} IS NULL
        OR ${references.pdfPage} <= ${pdf.pageCount}
      )
    ) IS TRUE
  `,
  isLocated: Table.expression(Schema.Boolean)`
    ${references.address} IS NOT NULL
    OR ${references.pdfPage} IS NOT NULL
    OR (
      ${pdf.pageCount} IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM ${sections}
        WHERE ${sections.editionId} = ${editions.id}
      )
    )
  `,
})

const RevisionIdentifier = Schema.Union([QuestionRevisionId, OralRevisionId])

export const makeQuestionDraftReferenceStatements = (
  sql: SqlClient.SqlClient,
  revisionColumn: 'writtenRevisionId' | 'oralRevisionId',
) => ({
  addReference: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: RevisionIdentifier,
      ...questionReferences.insertSchema(
        'position',
        'documentId',
        'address',
        'pdfPage',
        'kind',
        'isCritical',
      ).fields,
    }),
    execute: ({ revisionId, position, documentId, address, pdfPage, kind, isCritical }) => sql`
      INSERT INTO ${questionReferences} (${Table.names(
        questionReferences[revisionColumn],
        questionReferences.position,
        questionReferences.documentId,
        questionReferences.address,
        questionReferences.pdfPage,
        questionReferences.kind,
        questionReferences.isCritical,
      )})
      VALUES (${revisionId}, ${position}, ${documentId}, ${address}, ${pdfPage}, ${kind}, ${isCritical})
    `,
  }),
  findEssential: SqlSchema.findAll({
    Request: RevisionIdentifier,
    Result: essentialReference.Result,
    execute: revisionId => sql`
      SELECT ${essentialReference.columns}
      FROM ${references}
      JOIN ${documents} ON ${documents.id} = ${references.documentId}
      LEFT JOIN ${editions} ON ${editions.id} = ${documents.currentEditionId}
        AND ${editions.publishedAt} IS NOT NULL
      LEFT JOIN ${pdf} ON ${pdf.id} = ${editions.pdfAssetId}
      WHERE ${references[revisionColumn]} = ${revisionId}
        AND ${references.isCritical}
      ORDER BY ${references.position}
    `,
  }),
  recordVerification: SqlSchema.void({
    Request: Schema.Struct({
      revisionId: RevisionIdentifier,
      ...questionReferences.updateSchema('position', 'verifiedEditionId', 'verificationReasoning')
        .fields,
    }),
    execute: ({ revisionId, position, ...changes }) => sql`
      UPDATE ${questionReferences}
      SET ${sql.update(changes)}
      WHERE ${questionReferences[revisionColumn]} = ${revisionId}
        AND ${questionReferences.position} = ${position}
    `,
  }),
})
