import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { learner, pathId, pdfAsset, publishedDocument } from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import * as PathDocumentPdf from './PathDocumentPdf.js'

const located = (input: {
  readonly document: Option.Option<ReturnType<typeof publishedDocument>>
  readonly stored?: boolean
}) =>
  PathDocumentPdf.locate({
    userId: learner,
    pathId,
    code: publishedDocument().code,
    editionId: Option.none(),
  }).pipe(
    Effect.map(found => found.storageKey),
    Effect.catch(error => Effect.succeed(error._tag)),
    Effect.provide(
      Layer.mergeAll(
        Layer.mock(ReferenceDocumentReader, {
          pathDocument: () => Effect.succeed(input.document),
        }),
        Layer.mock(StoredFiles, {
          locations: () =>
            Effect.succeed(
              (input.stored ?? true) ? [{ id: pdfAsset.id, storageKey: pdfAsset.storageKey }] : [],
            ),
        }),
      ),
    ),
  )

describe('PathDocumentPdf', () => {
  it.effect.each([
    {
      situation: 'a stored file',
      input: { document: Option.some(publishedDocument()) },
      result: pdfAsset.storageKey,
    },
    {
      situation: 'no document',
      input: { document: Option.none() },
      result: 'ReferenceDocumentNotFound',
    },
    {
      situation: 'metadata only',
      input: { document: Option.some(publishedDocument({ availability: 'metadata_only' })) },
      result: 'ReferenceDocumentPdfUnavailable',
    },
    {
      situation: 'no file',
      input: { document: Option.some(publishedDocument({ pdfAssetId: Option.none() })) },
      result: 'ReferenceDocumentPdfUnavailable',
    },
    {
      situation: 'a lost file',
      input: { document: Option.some(publishedDocument()), stored: false },
      result: 'ReferenceDocumentPdfUnavailable',
    },
  ])('locates $situation', ({ input, result }) =>
    Effect.gen(function* () {
      expect(yield* located(input)).toBe(result)
    }),
  )
})
