import { readFile } from 'node:fs/promises'

import {
  candidateStatuses,
  rejectedCandidate,
  reviewCandidate,
  outdated,
} from '@inzpro/domain/modules/candidates/candidate'
import { pngMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'

import { catalogueId } from './CatalogueId.js'

export const seedCandidates = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const fileStorage = yield* FileStorage
  const asset = catalogueId('85', 1)
  const key = `candidate-images/${asset}.png`

  const body = yield* Effect.tryPromise(() =>
    readFile(new URL('./assets/stair-riser-height.png', import.meta.url)),
  )

  yield* fileStorage.put({ key, mediaType: pngMediaType, body })
  const batch = catalogueId('81', 1)

  const catalogue = {
    documents: [],
    categories: [{ id: catalogueId('82', 1), kind: 'topic', name: 'Schody' }],
    subcategories: [
      { id: catalogueId('82', 2), categoryId: catalogueId('82', 1), name: 'Wymiary' },
    ],
  }

  yield* sql`INSERT INTO candidate_batches (id, origin, label, catalogue)
   VALUES (${batch}, 'initial', 'Schody i pochylnie', ${JSON.stringify(catalogue)})
   ON CONFLICT DO NOTHING`

  for (const [index, status] of candidateStatuses.entries()) {
    const id = catalogueId('83', index)
    const question = `Jak ustalić wysokość stopnia? (${index + 1}) ![Schody](asset:${asset})`
    yield* sql`INSERT INTO question_candidates (id, batch_id, origin, external_id, kind, question, metadata, status)
   VALUES (${id}, ${batch}, 'initial', ${catalogueId('86', index)}, 'oral', ${question}, '{}', ${status})
   ON CONFLICT DO NOTHING`
    yield* sql`INSERT INTO candidate_events (id, candidate_id, status, reason, note)
   VALUES (${catalogueId('84', index)}, ${id}, ${status}, ${status === rejectedCandidate ? outdated : null}, ${status === reviewCandidate ? 'Sprawdź wymiary' : null})
   ON CONFLICT DO NOTHING`
    yield* sql`INSERT INTO candidate_images (candidate_id, asset_id, storage_key)
   VALUES (${id}, ${asset}, ${key})
   ON CONFLICT DO NOTHING`
  }
})
