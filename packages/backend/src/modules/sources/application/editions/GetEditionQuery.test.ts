import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  buildId,
  editionId,
  pdfAsset,
  pdfAssetId,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import * as GetEditionQuery from './GetEditionQuery.js'

const reading = (input: { readonly file: boolean; readonly stored: boolean }) => {
  const journal = makeJournal()

  return GetEditionQuery.execute({ actorId: SourceUploadStubs.manager, editionId }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceUploadStubs.staffServices(journal),
        Layer.mock(ReferenceDocuments, {
          requireEdition: () =>
            Effect.succeed(
              sourceEdition({
                pdfAssetId: input.file ? Option.some(pdfAssetId) : Option.none(),
              }),
            ),
        }),
        Layer.mock(EliBuildReader, { firstEditionBuild: () => Effect.succeedSome(buildId) }),
        Layer.mock(StoredFiles, {
          pdf: () => Effect.succeed(input.stored ? Option.some(pdfAsset) : Option.none()),
        }),
        Layer.mock(FileStorage, {
          signedGetUrl: key => Effect.succeed(`signed:${key}`),
        }),
      ),
    ),
  )
}

describe('GetEditionQuery', () => {
  it.effect.each([
    {
      situation: 'its file',
      file: true,
      pdf: Option.some({ url: `signed:${pdfAsset.storageKey}`, pageCount: pdfAsset.pageCount }),
    },
    { situation: 'no file', file: false, pdf: Option.none() },
  ])('returns an edition with $situation and the build to review', ({ file, pdf }) =>
    Effect.gen(function* () {
      const found = yield* reading({ file, stored: true })

      expect(found.pdf).toEqual(pdf)
      expect(found.reviewBuildId).toEqual(Option.some(buildId))
    }),
  )

  it.effect('does not answer for an edition whose file is lost', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(reading({ file: true, stored: false }))

      expect(failure._tag).toBe('ReferenceDocumentNotFound')
    }),
  )
})
