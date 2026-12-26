import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  documentEditions as editions,
  documentSectionContents,
  editionOfficialFiles,
  referenceDocuments as documents,
  sectionRelocations,
} from '~backend/database/tables/sources.js'
import { advisoryLockKey } from '~backend/runtime/database/AdvisoryLock.js'
import * as Table from '~backend/runtime/database/Table.js'

const fields = ['kind', 'code', 'abbreviation', 'title', 'description', 'eliIdentifier'] as const

const editionFields = [
  'label',
  'textKind',
  'effectiveFrom',
  'externalUrl',
  'pdfAssetId',
  'availability',
  'downloadable',
  'baseText',
  'amendingProvisions',
  'stateDate',
] as const

const editionIdentity = Table.select(editions.pick('id'))

export const makeSourceWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockEliIdentifier: SqlSchema.void({
    Request: EliIdentifier,
    execute: identifier =>
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${advisoryLockKey('eli-identifier', identifier)}, 0))`,
  }),
  recordOfficialFiles: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      editionOfficialFiles.insertSchema('editionId', 'assetId', 'title', 'position', 'sourceUrl'),
    ),
    execute: rows => sql`INSERT INTO ${editionOfficialFiles} ${sql.insert(rows)}`,
  }),
  lockEdition: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: editionIdentity.Result,
    execute: id =>
      sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.id} = ${id}
      LIMIT 1
      FOR NO KEY UPDATE
    `,
  }),
  clearSections: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id =>
      sql`
      DELETE FROM ${documentSectionContents}
      WHERE ${documentSectionContents.editionId} = ${id}
    `,
  }),
  clearRelocations: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      DELETE FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${id}
    `,
  }),
  clearOfficialFiles: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      DELETE FROM ${editionOfficialFiles}
      WHERE ${editionOfficialFiles.editionId} = ${id}
    `,
  }),
  removeEdition: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      DELETE FROM ${editions}
      WHERE ${editions.id} = ${id}
    `,
  }),
  createEdition: SqlSchema.findOne({
    Request: editions.insertSchema('documentId', ...editionFields),
    Result: Schema.Struct({ id: DocumentEditionId }),
    execute: values => sql`
      INSERT INTO ${editions} ${sql.insert(values)}
      RETURNING ${editions.id}
    `,
  }),
  editEdition: SqlSchema.void({
    Request: editions.updateSchema('id', ...editionFields),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${editions}
      SET ${sql.update(changes)}
      WHERE ${editions.id} = ${id}
    `,
  }),
  share: SqlSchema.void({
    Request: editions.updateSchema('id', 'availability', 'downloadable'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${editions}
      SET ${sql.update(changes)}
      WHERE ${editions.id} = ${id}
    `,
  }),
  create: SqlSchema.findOne({
    Result: Schema.Struct({ id: ReferenceDocumentId }),
    Request: documents.insertSchema(...fields),
    execute: values => sql`
      INSERT INTO ${documents} ${sql.insert(values)}
      RETURNING ${documents.id}
    `,
  }),
  edit: SqlSchema.void({
    Request: documents.updateSchema('id', ...fields),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${documents}
      SET ${sql.update(changes)}
      WHERE ${documents.id} = ${id}
    `,
  }),
  addSections: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      documentSectionContents.insertSchema(
        'editionId',
        'address',
        'parentAddress',
        'position',
        'title',
        'marker',
        'status',
        'content',
      ),
    ),
    execute: values => sql`INSERT INTO ${documentSectionContents} ${sql.insert(values)}`,
  }),
  publish: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id => sql`
      UPDATE ${editions}
      SET ${Table.names(editions.publishedAt)} = clock_timestamp()
      WHERE ${editions.id} = ${id}
        AND ${editions.publishedAt} IS NULL
    `,
  }),
  makeCurrent: SqlSchema.void({
    Request: documents.updateSchema('id', 'currentEditionId'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${documents}
      SET ${sql.update(changes)}
      WHERE ${documents.id} = ${id}
    `,
  }),
  addRelocation: SqlSchema.void({
    Request: sectionRelocations.insertSchema(
      'editionId',
      'fromEditionId',
      'fromAddress',
      'toAddress',
      'reason',
    ),
    execute: values => sql`INSERT INTO ${sectionRelocations} ${sql.insert(values)}`,
  }),
  retargetRelocation: SqlSchema.void({
    Request: sectionRelocations.insertSchema('editionId', 'fromAddress', 'toAddress'),
    execute: ({ editionId, fromAddress, toAddress }) => sql`
      UPDATE ${sectionRelocations}
      SET ${Table.names(sectionRelocations.toAddress)} = ${toAddress}
      WHERE ${sectionRelocations.editionId} = ${editionId}
        AND ${sectionRelocations.fromAddress} = ${fromAddress}
    `,
  }),
  removeRelocation: SqlSchema.void({
    Request: sectionRelocations.insertSchema('editionId', 'fromAddress'),
    execute: ({ editionId, fromAddress }) => sql`
      DELETE FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${editionId}
        AND ${sectionRelocations.fromAddress} = ${fromAddress}
    `,
  }),
})
