import { describe, expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option } from 'effect'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueDocumentMaterialNotFound } from '../ContentCatalogueApplicationErrors.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'
import * as GetCatalogueDocumentPdfQuery from './GetCatalogueDocumentPdfQuery.js'

const documentId = ReferenceDocumentId.make('00000000-0000-7000-8000-000000000001')

const request = { actorId: Catalogue.editor, documentId }

const storage = Layer.mock(FileStorage)({
  signedGetUrl: (key, lifetime) =>
    lifetime === signedReadLifetime ? Effect.succeed(`signed:${key}`) : Effect.die(lifetime),
})

const reading = (storageKey: Option.Option<string>) =>
  Layer.mergeAll(
    Catalogue.staffAccess,
    storage,
    Layer.mock(ReferenceCatalogueReader)({
      documentPdfStorageKey: id =>
        id === documentId ? Effect.succeed(storageKey) : Effect.die(id),
    }),
  )

describe('GetCatalogueDocumentPdfQuery', () => {
  it.effect('answers a short-lived address of the current PDF', () =>
    Effect.gen(function* () {
      expect(yield* GetCatalogueDocumentPdfQuery.execute(request)).toBe('signed:pdf-key')
    }).pipe(Effect.provide(reading(Option.some('pdf-key')))),
  )

  it.effect('refuses a document without a PDF', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(GetCatalogueDocumentPdfQuery.execute(request))).toEqual(
        new CatalogueDocumentMaterialNotFound(),
      )
    }).pipe(Effect.provide(reading(Option.none()))),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetCatalogueDocumentPdfQuery.execute({
          ...request,
          actorId: Catalogue.outsider,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Catalogue.staffAccess,
          Layer.mock(FileStorage)({}),
          Layer.mock(ReferenceCatalogueReader)({}),
        ),
      ),
    ),
  )
})
