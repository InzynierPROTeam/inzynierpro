import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId, pdfAsset, publishedDocument } from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import * as GetDocumentPdfQuery from './GetDocumentPdfQuery.js'

describe('GetDocumentPdfQuery', () => {
  it.effect.each([
    { textKind: 'official_consolidated' as const, result: `signed:${pdfAsset.storageKey}` },
    { textKind: 'editorial_consolidation' as const, result: 'ReferenceDocumentPdfUnavailable' },
  ])('signs an official text only: $textKind', ({ textKind, result }) => {
    const journal = makeJournal()
    const edition = { textKind }

    return Effect.gen(function* () {
      const url = yield* GetDocumentPdfQuery.execute({
        userId: learner,
        pathId,
        code: publishedDocument().code,
        editionId: Option.none(),
      }).pipe(Effect.catch(error => Effect.succeed(error._tag)))

      expect(url).toBe(result)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceAccessStubs.pathAccess(journal),
          Layer.mock(ReferenceDocumentReader, {
            pathDocument: () => Effect.succeedSome(publishedDocument(edition)),
          }),
          Layer.mock(StoredFiles, {
            locations: () => Effect.succeed([{ id: pdfAsset.id, storageKey: pdfAsset.storageKey }]),
          }),
          Layer.mock(FileStorage, { signedGetUrl: key => Effect.succeed(`signed:${key}`) }),
        ),
      ),
    )
  })
})
