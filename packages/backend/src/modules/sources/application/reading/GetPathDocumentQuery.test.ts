import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId, pdfAsset, publishedDocument } from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as GetPathDocumentQuery from './GetPathDocumentQuery.js'

const file = {
  assetId: pdfAsset.id,
  title: 'Act',
  sourceUrl: 'https://example.org/act',
  pageCount: pdfAsset.pageCount,
}

const reading = (document: Option.Option<ReturnType<typeof publishedDocument>>) => {
  const journal = makeJournal()

  return GetPathDocumentQuery.execute({
    userId: learner,
    pathId,
    code: publishedDocument().code,
    editionId: Option.none(),
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceAccessStubs.pathAccess(journal),
        Layer.mock(ReferenceDocumentReader, { pathDocument: () => Effect.succeed(document) }),
        Layer.mock(SourceReader, {
          officialFiles: () => Effect.succeed([{ ...file, position: 0 }]),
        }),
      ),
    ),
  )
}

describe('GetPathDocumentQuery', () => {
  it.effect.each([
    { downloadable: true, files: [file] },
    { downloadable: false, files: [] },
  ])('names official files only when they may be downloaded: $downloadable', row =>
    Effect.gen(function* () {
      const found = yield* reading(
        Option.some(publishedDocument({ downloadable: row.downloadable })),
      )

      expect(found.files).toEqual(row.files)
    }),
  )

  it.effect('does not know a document outside the path', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading(Option.none())))._tag).toBe('ReferenceDocumentNotFound')
    }),
  )
})
