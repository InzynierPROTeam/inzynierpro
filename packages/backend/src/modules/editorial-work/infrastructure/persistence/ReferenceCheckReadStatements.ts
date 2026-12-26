import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { topicReference } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  fragmentImpactDecisions,
  referenceCheckVerifications,
  referenceChecks,
} from '~backend/database/tables/editorial-work.js'
import {
  editorialRevisions,
  questionReferences,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const EditionPair = Schema.Struct({
  fromEditionId: DocumentEditionId,
  toEditionId: DocumentEditionId,
})

const questionKind = referenceChecks.questionKind.schema
const questionId = referenceChecks.questionId.schema
const revisionId = referenceChecks.revisionId.schema

const check = Table.select(
  referenceChecks.pick(
    'itemId',
    'fromEditionId',
    'toEditionId',
    'questionKind',
    'questionId',
    'revisionId',
    'fragments',
  ),
)

const decision = Table.select(
  fragmentImpactDecisions.pick('id', 'itemId', 'beforeAddress', 'afterAddress', 'reasoning'),
)

const verification = Table.select(referenceCheckVerifications.pick('reasoning'))

const affected = Table.select({
  questionKind: editorialRevisions.type,
  questionId: editorialRevisions.questionId,
  revisionId: editorialRevisions.revisionId,
  address: Table.expression(DocumentSectionAddress)`${questionReferences.address}`,
})

export const makeReferenceCheckReadStatements = (sql: SqlClient.SqlClient) => ({
  findEssentialAddresses: SqlSchema.findAll({
    Request: Schema.Struct({ documentId: ReferenceDocumentId, revisionId }),
    Result: Schema.Struct({ address: DocumentSectionAddress }),
    execute: input => sql`
      SELECT DISTINCT ${questionReferences.address}
      FROM ${questionReferences}
      WHERE ${questionReferences.documentId} = ${input.documentId}
        AND COALESCE(${questionReferences.writtenRevisionId}, ${questionReferences.oralRevisionId}) = ${input.revisionId}
        AND ${questionReferences.isCritical}
        AND ${questionReferences.kind} <> ${topicReference}
        AND ${questionReferences.address} IS NOT NULL
    `,
  }),
  findAffected: SqlSchema.findAll({
    Request: Schema.Struct({
      documentId: ReferenceDocumentId,
      addresses: Schema.Array(DocumentSectionAddress),
    }),
    Result: affected.Result,
    execute: ({ documentId, addresses }) => sql`
      SELECT DISTINCT ${affected.columns}
      FROM ${questionReferences}
      JOIN ${editorialRevisions}
        ON ${editorialRevisions.revisionId} = COALESCE(
          ${questionReferences.writtenRevisionId}, ${questionReferences.oralRevisionId}
        )
      WHERE ${editorialRevisions.current}
        AND ${questionReferences.documentId} = ${documentId}
        AND ${questionReferences.isCritical}
        AND ${questionReferences.kind} <> ${topicReference}
        AND ${questionReferences.address} = ANY(${addresses}::text[])
      ORDER BY question_kind, question_id, address
    `,
  }),
  findCheck: SqlSchema.findOneOption({
    Request: WorkItemId,
    Result: check.Result,
    execute: itemId => sql`
      SELECT ${check.columns}
      FROM ${referenceChecks}
      WHERE ${referenceChecks.itemId} = ${itemId}
      LIMIT 1
    `,
  }),
  findEditionCheck: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: Schema.Struct({}),
    execute: editionId => sql`
      SELECT 1
      FROM ${referenceChecks}
      WHERE ${referenceChecks.fromEditionId} = ${editionId}
        OR ${referenceChecks.toEditionId} = ${editionId}
      LIMIT 1
    `,
  }),
  findExistingCheck: SqlSchema.findOneOption({
    Request: Schema.Struct({ ...EditionPair.fields, questionKind, questionId, revisionId }),
    Result: Schema.Struct({}),
    execute: input => sql`
      SELECT 1
      FROM ${referenceChecks}
      WHERE ${referenceChecks.fromEditionId} = ${input.fromEditionId}
        AND ${referenceChecks.toEditionId} = ${input.toEditionId}
        AND ${referenceChecks.questionKind} = ${input.questionKind}
        AND ${referenceChecks.questionId} = ${input.questionId}
        AND ${referenceChecks.revisionId} = ${input.revisionId}
      LIMIT 1
    `,
  }),
  findDecisions: SqlSchema.findAll({
    Request: EditionPair,
    Result: decision.Result,
    execute: ({ fromEditionId, toEditionId }) => sql`
      SELECT ${decision.columns}
      FROM ${fragmentImpactDecisions}
      WHERE ${fragmentImpactDecisions.fromEditionId} = ${fromEditionId}
        AND ${fragmentImpactDecisions.toEditionId} = ${toEditionId}
      ORDER BY ${fragmentImpactDecisions.id}
    `,
  }),
  findVerification: SqlSchema.findOneOption({
    Request: WorkItemId,
    Result: verification.Result,
    execute: itemId => sql`
      SELECT ${verification.columns}
      FROM ${referenceCheckVerifications}
      WHERE ${referenceCheckVerifications.itemId} = ${itemId}
      LIMIT 1
    `,
  }),
  findCurrentRevision: SqlSchema.findOneOption({
    Request: Schema.Struct({ questionKind, questionId, revisionId }),
    Result: Schema.Struct({}),
    execute: input => sql`
      SELECT 1 FROM ${editorialRevisions}
      WHERE ${editorialRevisions.type} = ${input.questionKind}
        AND ${editorialRevisions.questionId} = ${input.questionId}
        AND ${editorialRevisions.revisionId} = ${input.revisionId}
        AND ${editorialRevisions.current}
      LIMIT 1
    `,
  }),
})
