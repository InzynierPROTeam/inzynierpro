import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { legalActsSyllabus } from '@inzpro/domain/modules/learning-content/syllabus'
import { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import {
  documentEditions,
  documentSectionContents,
  eliBuilds,
  pathDocuments,
  pathScopeDocuments,
  pathScopeVersions,
  pathScopeVersionSessions,
  referenceDocuments,
  sectionRelocations,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

const testScopeLabel = 'Test list'

const PathDocument = Schema.Struct({
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
})

export const ScopeVersionFixture = Schema.Struct({
  pathId: QualificationPathId,
  label: Schema.NonEmptyString,
  sessionIds: Schema.Array(ExamSessionId),
  documents: Schema.Array(
    Schema.Struct({
      documentId: ReferenceDocumentId,
      editionId: Schema.optionalKey(DocumentEditionId),
      depth: Schema.optionalKey(KnowledgeDepth),
      partialScope: Schema.optionalKey(Schema.NonEmptyString),
      coveredUnits: Schema.optionalKey(Schema.Array(DocumentSectionAddress)),
    }),
  ),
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
      ), interpretation AS (
        INSERT INTO syllabus_interpretations (edition_id, author_id, version)
        SELECT id, ${authorId}, 1 FROM edition
        RETURNING id
      )
      INSERT INTO syllabus_confirmations (interpretation_id, actor_id)
      SELECT id, ${authorId} FROM interpretation
    `,
  }),
  addScopeVersionWithout: SqlSchema.findOne({
    Request: Schema.Struct({ pathId: QualificationPathId, documentId: ReferenceDocumentId }),
    Result: Schema.Struct({ id: PathScopeVersionId }),
    execute: ({ pathId, documentId }) => sql`
      WITH previous AS (
        SELECT path_scope_version(${pathId}, NULL) AS id
      ), added AS (
        INSERT INTO path_scope_versions (qualification_path_id, version, label, previous_version_id)
        SELECT ${pathId}, MAX(version) + 1, 'Narrowed', (SELECT id FROM previous)
        FROM path_scope_versions
        WHERE qualification_path_id = ${pathId}
        RETURNING id
      ), copied AS (
        INSERT INTO path_scope_documents (
          scope_version_id, qualification_path_id, document_id, edition_id, position
        )
        SELECT added.id, d.qualification_path_id, d.document_id, d.edition_id, d.position
        FROM added, previous, path_scope_documents d
        WHERE d.scope_version_id = previous.id AND d.document_id <> ${documentId}
      )
      SELECT id FROM added
    `,
  }),
  addScopeVersionLimiting: SqlSchema.findOne({
    Request: Schema.Struct({ pathId: QualificationPathId, documentId: ReferenceDocumentId }),
    Result: Schema.Struct({ id: PathScopeVersionId }),
    execute: ({ pathId, documentId }) => sql`
      WITH previous AS (
        SELECT path_scope_version(${pathId}, NULL) AS id
      ), added AS (
        INSERT INTO path_scope_versions (qualification_path_id, version, label, previous_version_id)
        SELECT ${pathId}, MAX(version) + 1, 'Limited', (SELECT id FROM previous)
        FROM path_scope_versions
        WHERE qualification_path_id = ${pathId}
        RETURNING id
      ), copied AS (
        INSERT INTO path_scope_documents (
          scope_version_id, qualification_path_id, document_id, edition_id, position, partial_scope
        )
        SELECT added.id, d.qualification_path_id, d.document_id, d.edition_id, d.position,
          CASE WHEN d.document_id = ${documentId} THEN 'Chapter 1 only' END
        FROM added, previous, path_scope_documents d
        WHERE d.scope_version_id = previous.id
      )
      SELECT id FROM added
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
  registerDocument: SqlSchema.void({
    Request: pathDocuments.insertSchema('qualificationPathId', 'documentId'),
    execute: values => sql`INSERT INTO ${pathDocuments} ${sql.insert(values)}`,
  }),
  ensureScopeVersion: SqlSchema.void({
    Request: QualificationPathId,
    execute: pathId => sql`
      INSERT INTO ${pathScopeVersions} (${Table.names(
        pathScopeVersions.qualificationPathId,
        pathScopeVersions.version,
        pathScopeVersions.label,
      )})
      VALUES (${pathId}, 1, ${testScopeLabel})
      ON CONFLICT (${Table.names(pathScopeVersions.qualificationPathId, pathScopeVersions.version)}) DO NOTHING
    `,
  }),
  appendToEveryScope: SqlSchema.void({
    Request: PathDocument,
    execute: ({ pathId, documentId }) => sql`
      INSERT INTO ${pathScopeDocuments} (${Table.names(
        pathScopeDocuments.scopeVersionId,
        pathScopeDocuments.qualificationPathId,
        pathScopeDocuments.documentId,
        pathScopeDocuments.position,
      )})
      SELECT ${pathScopeVersions.id}, ${pathId}, ${documentId},
        COALESCE((
          SELECT MAX(${pathScopeDocuments.position})
          FROM ${pathScopeDocuments}
          WHERE ${pathScopeDocuments.scopeVersionId} = ${pathScopeVersions.id}
        ), 0) + 1
      FROM ${pathScopeVersions}
      WHERE ${pathScopeVersions.qualificationPathId} = ${pathId}
    `,
  }),
  addScopeVersion: SqlSchema.void({
    Request: ScopeVersionFixture,
    execute: ({ pathId, label, sessionIds, documents }) => sql`
      WITH version AS (
        INSERT INTO ${pathScopeVersions} (${Table.names(
          pathScopeVersions.qualificationPathId,
          pathScopeVersions.version,
          pathScopeVersions.label,
          pathScopeVersions.actsLabel,
          pathScopeVersions.previousVersionId,
        )})
        SELECT ${pathId}, COALESCE(MAX(${pathScopeVersions.version}), 0) + 1, ${label}, ${label},
          path_scope_version(${pathId}, NULL)
        FROM ${pathScopeVersions}
        WHERE ${pathScopeVersions.qualificationPathId} = ${pathId}
        RETURNING id
      ), sessions AS (
        INSERT INTO ${pathScopeVersionSessions} (${Table.names(
          pathScopeVersionSessions.scopeVersionId,
          pathScopeVersionSessions.examSessionId,
          pathScopeVersionSessions.listKind,
        )})
        SELECT version.id, session.id, ${legalActsSyllabus}
        FROM version, unnest(${sessionIds}::uuid[]) AS session(id)
      ), registered AS (
        INSERT INTO ${pathDocuments} (${Table.names(
          pathDocuments.qualificationPathId,
          pathDocuments.documentId,
        )})
        SELECT ${pathId}, listed.id
        FROM unnest(${documents.map(document => document.documentId)}::uuid[]) AS listed(id)
        ON CONFLICT DO NOTHING
      )
      INSERT INTO ${pathScopeDocuments} (${Table.names(
        pathScopeDocuments.scopeVersionId,
        pathScopeDocuments.qualificationPathId,
        pathScopeDocuments.documentId,
        pathScopeDocuments.editionId,
        pathScopeDocuments.position,
        pathScopeDocuments.depth,
        pathScopeDocuments.partialScope,
        pathScopeDocuments.coveredUnits,
      )})
      SELECT version.id, ${pathId}, listed."documentId", listed."editionId", listed.position,
        listed.depth, listed."partialScope", COALESCE(listed."coveredUnits", '[]'::jsonb)
      FROM version, jsonb_to_recordset(${JSON.stringify(
        documents.map((document, index) => ({ ...document, position: index + 1 })),
      )}::jsonb) AS listed(
        "documentId" uuid, "editionId" uuid, position integer, depth text,
        "partialScope" text, "coveredUnits" jsonb
      )
    `,
  }),
})

export const write = <A, E, R>(
  write: (statements: ReturnType<typeof makeSourceFixtureStatements>) => Effect.Effect<A, E, R>,
) =>
  SqlClient.SqlClient.pipe(
    Effect.flatMap(sql => write(makeSourceFixtureStatements(sql))),
    InfrastructureError.wrap('SourceFixtures'),
  )
