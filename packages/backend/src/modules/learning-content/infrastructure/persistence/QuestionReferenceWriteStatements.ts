import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { questionReferences } from '~backend/database/tables/learning-content.js'
import {
  documentEditions,
  documentSectionContents,
  referenceDocuments,
} from '~backend/database/tables/sources.js'
import { storedFiles } from '~backend/database/tables/storage.js'
import * as Table from '~backend/runtime/database/Table.js'

import type { DraftReference, ReferenceVerification } from '../../domain/QuestionDraft.js'

const references = questionReferences.as('r')

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const pdf = storedFiles.as('pdf')

const sections = documentSectionContents.as('s')

const essentialReference = Table.select({
  position: references.position,
  currentEditionId: Table.nullable(editions.id),
  verifiedEditionId: references.verifiedEditionId,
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

export const makeQuestionReferenceWriteStatements = (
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

export const questionDraftReferences = (
  sql: SqlClient.SqlClient,
  revisionColumn: 'writtenRevisionId' | 'oralRevisionId',
) => {
  const statements = makeQuestionReferenceWriteStatements(sql, revisionColumn)

  type RevisionId = QuestionRevisionId | OralRevisionId

  const insertReferences = Effect.fnUntraced(function* (
    revisionId: RevisionId,
    references: ReadonlyArray<DraftReference>,
  ) {
    for (const [index, reference] of references.entries()) {
      yield* statements.addReference({
        revisionId,
        position: QuestionReferencePosition.make(index + 1),
        documentId: reference.documentId,
        address: reference.address,
        pdfPage: reference.page,
        kind: reference.kind,
        isCritical: reference.isCritical,
      })
    }
  })

  return {
    insertReferences,
    essentialReferences: Effect.fn(
      'LearningContent.QuestionReferenceWriteStatements.essentialReferences',
    )(function* (revisionId: RevisionId) {
      const rows = yield* statements.findEssential(revisionId)

      return rows.map(({ currentEditionId, ...row }) => ({
        ...row,
        currentEditionId: Option.fromNullOr(currentEditionId),
      }))
    }),
    recordReferenceVerification: Effect.fn(
      'LearningContent.QuestionReferenceWriteStatements.recordReferenceVerification',
    )(function* (
      revisionId: RevisionId,
      { position, editionId, reasoning }: ReferenceVerification,
    ) {
      yield* statements.recordVerification({
        revisionId,
        position,
        verifiedEditionId: Option.some(editionId),
        verificationReasoning: Option.some(reasoning),
      })
    }),
  }
}
