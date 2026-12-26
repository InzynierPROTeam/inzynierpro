import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import {
  learner,
  otherPdfAssetId,
  pathId,
  pdfAsset,
  publishedDocument,
} from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as GetDocumentPdfDownloadQuery from './GetDocumentPdfDownloadQuery.js'

const official = (assetId: typeof pdfAsset.id, position: number) => ({
  assetId,
  title: `Part ${position}`,
  sourceUrl: 'https://example.org/act',
  pageCount: pdfAsset.pageCount,
  position,
})

const downloading = (input: {
  readonly downloadable?: boolean
  readonly files?: ReadonlyArray<ReturnType<typeof official>>
}) => {
  const journal = makeJournal()
  const edition = { downloadable: input.downloadable ?? true }

  return GetDocumentPdfDownloadQuery.execute({
    userId: learner,
    pathId,
    code: publishedDocument().code,
    editionId: Option.none(),
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceAccessStubs.pathAccess(journal),
        Layer.mock(ReferenceDocumentReader, {
          pathDocument: () => Effect.succeedSome(publishedDocument(edition)),
        }),
        Layer.mock(StoredFiles, {
          locations: ids =>
            Effect.succeed(
              ids
                .filter(id => id === pdfAsset.id)
                .map(id => ({ id, storageKey: pdfAsset.storageKey })),
            ),
        }),
        Layer.mock(SourceReader, {
          officialFiles: () => Effect.succeed(input.files ?? []),
        }),
        Layer.mock(FileStorage, {
          signedDownloadUrl: (key, _, name) => Effect.succeed(`${key} as ${name}`),
        }),
      ),
    ),
  )
}

describe('GetDocumentPdfDownloadQuery', () => {
  it.effect('names the download after the document', () =>
    Effect.gen(function* () {
      expect(yield* downloading({})).toEqual({
        url: `${pdfAsset.storageKey} as building-law.pdf`,
      })
    }),
  )

  it.effect('signs every official file, the first one as the main link', () =>
    Effect.gen(function* () {
      const found = yield* downloading({ files: [official(pdfAsset.id, 0)] })

      expect(found).toMatchObject({
        url: `${pdfAsset.storageKey} as Part 0.pdf`,
        files: [{ assetId: pdfAsset.id, url: `${pdfAsset.storageKey} as Part 0.pdf` }],
      })
    }),
  )

  it.effect.each([
    {
      situation: 'a download that is not allowed',
      input: { downloadable: false },
      failure: 'DocumentDownloadNotAllowed',
    },
    {
      situation: 'a lost official file',
      input: { files: [official(pdfAsset.id, 0), official(otherPdfAssetId, 1)] },
      failure: 'ReferenceDocumentPdfUnavailable',
    },
  ])('refuses $situation', ({ input, failure }) =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(downloading(input)))._tag).toBe(failure)
    }),
  )
})
