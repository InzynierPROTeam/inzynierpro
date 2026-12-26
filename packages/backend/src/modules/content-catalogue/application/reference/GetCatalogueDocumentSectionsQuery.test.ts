import { describe, expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueDocumentMaterialNotFound } from '../ContentCatalogueApplicationErrors.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'
import * as GetCatalogueDocumentSectionsQuery from './GetCatalogueDocumentSectionsQuery.js'

const documentId = ReferenceDocumentId.make('00000000-0000-7000-8000-000000000001')

const request = { actorId: Catalogue.editor, documentId }

const later = Catalogue.sectionAt('art:6')

const first = Catalogue.sectionAt('art:5')

const nested = Catalogue.sectionAt('art:5/ust:1', 'art:5')

describe('GetCatalogueDocumentSectionsQuery', () => {
  it.effect('answers the units in document order, nested ones after their parent', () =>
    Effect.gen(function* () {
      expect(yield* GetCatalogueDocumentSectionsQuery.execute(request)).toEqual({
        edition: Catalogue.edition,
        sections: [first, nested, later],
      })
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(ReferenceCatalogueReader)({
            siblingOrderedSections: id =>
              id === documentId
                ? Effect.succeedSome({
                    edition: Catalogue.edition,
                    sections: [first, later, nested],
                  })
                : Effect.die(id),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses a document with no published structure', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(GetCatalogueDocumentSectionsQuery.execute(request))).toEqual(
        new CatalogueDocumentMaterialNotFound(),
      )
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(ReferenceCatalogueReader)({
            siblingOrderedSections: () => Effect.succeedNone,
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetCatalogueDocumentSectionsQuery.execute({
          ...request,
          actorId: Catalogue.outsider,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(ReferenceCatalogueReader)({}))),
    ),
  )
})
