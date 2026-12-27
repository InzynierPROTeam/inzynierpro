import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  PathDocumentPosition,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import {
  documentEditions,
  documentSectionContents,
  eliBuilds,
  pathDocuments,
  referenceDocuments,
  sectionRelocations,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

const nextDocument = Table.select({
  position: Table.expression(PathDocumentPosition)`COALESCE(MAX(${pathDocuments.position}), 0) + 1`,
})

const buildFailure = Table.select({ failureReason: eliBuilds.failureReason })

const makeSourceFixtureStatements = (sql: SqlClient.SqlClient) => ({
  addDocument: SqlSchema.void({
    Request: referenceDocuments.insertSchema(
      'id',
      'kind',
      'code',
      'abbreviation',
      'title',
      'description',
    ),
    execute: values => sql`INSERT INTO ${referenceDocuments} ${sql.insert(values)}`,
  }),
  addEdition: SqlSchema.void({
    Request: Schema.Struct({
      ...documentEditions.insertSchema(
        'id',
        'documentId',
        'label',
        'textKind',
        'effectiveFrom',
        'externalUrl',
        'pdfAssetId',
        'availability',
        'downloadable',
      ).fields,
      published: Schema.Boolean,
    }),
    execute: edition => {
      const publishedAt = edition.published ? sql`clock_timestamp()` : sql`NULL`

      return sql`
        INSERT INTO ${documentEditions} (${Table.names(
          documentEditions.id,
          documentEditions.documentId,
          documentEditions.label,
          documentEditions.textKind,
          documentEditions.effectiveFrom,
          documentEditions.externalUrl,
          documentEditions.pdfAssetId,
          documentEditions.availability,
          documentEditions.downloadable,
          documentEditions.publishedAt,
        )})
        VALUES (${edition.id}, ${edition.documentId}, ${edition.label}, ${edition.textKind}, ${edition.effectiveFrom}, ${edition.externalUrl}, ${edition.pdfAssetId}, ${edition.availability}, ${edition.downloadable}, ${publishedAt})
      `
    },
  }),
  saveSectionContent: SqlSchema.void({
    Request: documentSectionContents.insertSchema(
      'editionId',
      'address',
      'parentAddress',
      'position',
      'title',
      'marker',
      'status',
      'content',
    ),
    execute: values => sql`
      INSERT INTO ${documentSectionContents} ${sql.insert(values)}
      ON CONFLICT (${Table.names(documentSectionContents.editionId, documentSectionContents.address)})
      DO UPDATE SET ${Table.assignExcluded(
        documentSectionContents.parentAddress,
        documentSectionContents.position,
        documentSectionContents.title,
        documentSectionContents.marker,
        documentSectionContents.status,
        documentSectionContents.content,
      )}
    `,
  }),
  limitEditionToMetadata: SqlSchema.void({
    Request: DocumentEditionId,
    execute: editionId => sql`
      UPDATE ${documentEditions}
      SET ${Table.names(documentEditions.availability)} = 'metadata_only'
      WHERE ${documentEditions.id} = ${editionId}
    `,
  }),
  publishEdition: SqlSchema.void({
    Request: DocumentEditionId,
    execute: editionId => sql`
      UPDATE ${documentEditions}
      SET ${Table.names(documentEditions.publishedAt)} = clock_timestamp()
      WHERE ${documentEditions.id} = ${editionId}
        AND ${documentEditions.publishedAt} IS NULL
    `,
  }),
  addSectionRelocation: SqlSchema.void({
    Request: sectionRelocations.insertSchema(
      'editionId',
      'fromEditionId',
      'fromAddress',
      'toAddress',
      'reason',
    ),
    execute: values => sql`INSERT INTO ${sectionRelocations} ${sql.insert(values)}`,
  }),
  backdateSectionRelocation: SqlSchema.void({
    Request: sectionRelocations.insertSchema('editionId', 'fromAddress'),
    execute: ({ editionId, fromAddress }) => sql`
      UPDATE ${sectionRelocations}
      SET ${Table.names(sectionRelocations.createdAt)} = ${sectionRelocations.createdAt} - INTERVAL '1 day'
      WHERE ${sectionRelocations.editionId} = ${editionId}
        AND ${sectionRelocations.fromAddress} = ${fromAddress}
    `,
  }),
  makeCurrentEdition: SqlSchema.void({
    Request: Schema.Struct({ documentId: ReferenceDocumentId, editionId: DocumentEditionId }),
    execute: ({ documentId, editionId }) => sql`
      UPDATE ${referenceDocuments}
      SET ${Table.names(referenceDocuments.currentEditionId)} = ${editionId}
      WHERE ${referenceDocuments.id} = ${documentId}
    `,
  }),
  findNextDocumentPosition: SqlSchema.findOne({
    Request: QualificationPathId,
    Result: nextDocument.Result,
    execute: pathId => sql`
      SELECT ${nextDocument.columns}
      FROM ${pathDocuments}
      WHERE ${pathDocuments.qualificationPathId} = ${pathId}
    `,
  }),
  addEliBuild: SqlSchema.void({
    Request: eliBuilds.insertSchema('identifier', 'actorId'),
    execute: values => sql`INSERT INTO ${eliBuilds} ${sql.insert(values)}`,
  }),
  addSyllabusInterpretation: SqlSchema.void({
    Request: UserId,
    execute: authorId => sql`
      WITH file AS (
        INSERT INTO stored_files (storage_key, media_type, size_bytes, page_count)
        VALUES ('probe/syllabi/' || uuidv7(), 'application/pdf', 10, 1)
        RETURNING id
      ), series AS (
        INSERT INTO syllabus_series (general_chamber_id, kind, name)
        SELECT id, 'legal_acts', 'Probe list' FROM general_chambers ORDER BY id LIMIT 1
        ON CONFLICT (general_chamber_id, kind) DO UPDATE SET name = syllabus_series.name
        RETURNING id
      ), edition AS (
        INSERT INTO syllabus_editions (series_id, number, published_on, state_date, pdf_asset_id)
        SELECT series.id, uuidv7()::text, now(), now(), file.id FROM series, file
        RETURNING id
      )
      INSERT INTO syllabus_interpretations (edition_id, author_id, version)
      SELECT id, ${authorId}, 1 FROM edition
    `,
  }),
  findBuildFailure: SqlSchema.findOne({
    Request: EliBuildId,
    Result: buildFailure.Result,
    execute: id => sql`
      SELECT ${buildFailure.columns}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.id} = ${id}
    `,
  }),
  attachDocument: SqlSchema.void({
    Request: pathDocuments.insertSchema('qualificationPathId', 'documentId', 'position'),
    execute: values => sql`INSERT INTO ${pathDocuments} ${sql.insert(values)}`,
  }),
})

export const write = <A, E, R>(
  write: (statements: ReturnType<typeof makeSourceFixtureStatements>) => Effect.Effect<A, E, R>,
) =>
  SqlClient.SqlClient.pipe(
    Effect.flatMap(sql => write(makeSourceFixtureStatements(sql))),
    InfrastructureError.wrap('SourceFixtures'),
  )
