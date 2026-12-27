import { ContentAssetId, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  detailedKnowledge,
  documentSyllabusItem,
  generalKnowledge,
  legalActsSyllabus,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { DateTime, Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { PDFDocument } from 'pdf-lib'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'

import { catalogueId } from './CatalogueId.js'
import { seededReferenceDocumentIds } from './ReferenceDocuments.js'
import { buildingLaw } from './WrittenContent.js'

const syllabusPdfAssetId = ContentAssetId.make(catalogueId('95', 1))

const syllabusPdfStorageKey = `content-assets/${syllabusPdfAssetId}.pdf`

const syllabusPdfDate = DateTime.toDate(DateTime.makeUnsafe('2026-01-01T00:00:00Z'))

const partialBuildingLaw = 'Tylko przepisy dotyczące projektowania i wykonywania robót budowlanych.'

const entries = (documentIds: ReadonlyArray<string>, depth: string) =>
  documentIds.map(documentId => ({ documentId, depth, partialScope: null }))

const series = [
  {
    id: catalogueId('96', 1),
    chamberId: catalogueId('50', 1),
    name: 'Wykaz aktów prawnych PIIB (demonstracyjny)',
    pathId: catalogueId('10', 1),
    editions: [
      {
        id: catalogueId('97', 1),
        number: '1/2027',
        publishedOn: '2027-01-14T23:00:00.000Z',
        sessionId: catalogueId('90', 1),
        entries: entries(seededReferenceDocumentIds, detailedKnowledge),
      },
      {
        id: catalogueId('97', 2),
        number: '2/2027',
        publishedOn: '2027-06-30T22:00:00.000Z',
        sessionId: catalogueId('90', 3),
        entries: entries(seededReferenceDocumentIds.slice(0, -1), detailedKnowledge).map(entry =>
          entry.documentId === buildingLaw
            ? { ...entry, depth: generalKnowledge, partialScope: partialBuildingLaw }
            : entry,
        ),
      },
    ],
  },
  {
    id: catalogueId('96', 2),
    chamberId: catalogueId('50', 2),
    name: 'Wykaz aktów prawnych IARP (demonstracyjny)',
    pathId: catalogueId('10', 2),
    editions: [
      {
        id: catalogueId('97', 3),
        number: '1/2027',
        publishedOn: '2027-01-14T23:00:00.000Z',
        sessionId: catalogueId('90', 2),
        entries: entries([buildingLaw], detailedKnowledge),
      },
      {
        id: catalogueId('97', 4),
        number: '2/2027',
        publishedOn: '2027-06-30T22:00:00.000Z',
        sessionId: catalogueId('90', 4),
        entries: entries([buildingLaw], generalKnowledge),
      },
    ],
  },
]

const seedSyllabusPdf = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const fileStorage = yield* FileStorage

  const body = yield* Effect.tryPromise(async () => {
    const document = await PDFDocument.create()

    document.setCreationDate(syllabusPdfDate)
    document.setModificationDate(syllabusPdfDate)
    document.addPage().drawText('Demo syllabus. Synthetic content only.', { x: 50, y: 750 })

    return document.save()
  })

  yield* fileStorage.put({ key: syllabusPdfStorageKey, mediaType: pdfMediaType, body })
  yield* sql`INSERT INTO stored_files (id,storage_key,media_type,size_bytes,page_count)
    VALUES (${syllabusPdfAssetId},${syllabusPdfStorageKey},${pdfMediaType},${body.byteLength},1)
    ON CONFLICT (id) DO NOTHING`
})

type SyllabusSeed = (typeof series)[number]

const seedInterpretation = Effect.fnUntraced(function* (
  pathId: string,
  edition: SyllabusSeed['editions'][number],
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO syllabus_interpretations (edition_id,version) VALUES (${edition.id},1)
    ON CONFLICT (edition_id,version) DO NOTHING`

  for (const [index, entry] of edition.entries.entries()) {
    const position = index + 1

    const target = JSON.stringify({ kind: documentSyllabusItem, documentId: entry.documentId })

    yield* sql`INSERT INTO syllabus_items (interpretation_id,position,title,target,partial_scope)
      SELECT i.id,${position},d.title,${target}::jsonb,${entry.partialScope} FROM syllabus_interpretations i, reference_documents d
      WHERE i.edition_id=${edition.id} AND i.version=1 AND d.id=${entry.documentId}
      ON CONFLICT (interpretation_id,position) DO NOTHING`
    yield* sql`INSERT INTO syllabus_item_paths (interpretation_id,position,qualification_path_id,depth)
      SELECT id,${position},${pathId},${entry.depth} FROM syllabus_interpretations WHERE edition_id=${edition.id} AND version=1
      ON CONFLICT DO NOTHING`
  }

  yield* sql`INSERT INTO syllabus_confirmations (interpretation_id)
    SELECT id FROM syllabus_interpretations WHERE edition_id=${edition.id} AND version=1
    ON CONFLICT DO NOTHING`
})

const seedSeries = Effect.fnUntraced(function* (seed: SyllabusSeed) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO syllabus_series (id,general_chamber_id,kind,name)
    VALUES (${seed.id},${seed.chamberId},${legalActsSyllabus},${seed.name})
    ON CONFLICT DO NOTHING`

  let previousEditionId: string | null = null

  for (const edition of seed.editions) {
    yield* sql`INSERT INTO syllabus_editions (id,series_id,number,published_on,state_date,previous_edition_id,pdf_asset_id)
      VALUES (${edition.id},${seed.id},${edition.number},${edition.publishedOn},${edition.publishedOn},${previousEditionId},${syllabusPdfAssetId})
      ON CONFLICT (id) DO NOTHING`
    yield* sql`INSERT INTO syllabus_edition_sessions (edition_id,exam_session_id) VALUES (${edition.id},${edition.sessionId})
      ON CONFLICT DO NOTHING`
    yield* seedInterpretation(seed.pathId, edition)

    previousEditionId = edition.id
  }
})

export const seedSyllabusCatalogue = Effect.gen(function* () {
  yield* seedSyllabusPdf
  yield* Effect.forEach(series, seedSeries, { discard: true })
})
