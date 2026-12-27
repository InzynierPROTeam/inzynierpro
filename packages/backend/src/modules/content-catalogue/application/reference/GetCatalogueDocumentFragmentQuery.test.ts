import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueDocumentMaterialNotFound } from '../ContentCatalogueApplicationErrors.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'
import * as GetCatalogueDocumentFragmentQuery from './GetCatalogueDocumentFragmentQuery.js'

const documentId = ReferenceDocumentId.make('00000000-0000-7000-8000-000000000001')

const address = DocumentSectionAddress.make('art:5')

const root = Catalogue.sectionAt('art:5')

const child = Catalogue.sectionAt('art:5/ust:1', 'art:5')

const sibling = Catalogue.sectionAt('art:6')

const source = {
  edition: Catalogue.edition,
  root,
  sections: [root, child, sibling],
}

const request = {
  actorId: Catalogue.editor,
  documentId,
  address,
  editionId: Option.none(),
}

describe('GetCatalogueDocumentFragmentQuery', () => {
  it.effect('answers the unit with what is nested in it and nothing beside it', () =>
    Effect.gen(function* () {
      expect(yield* GetCatalogueDocumentFragmentQuery.execute(request)).toEqual({
        edition: Catalogue.edition,
        sections: [root, child],
      })
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(ReferenceCatalogueReader)({
            fragmentSource: (givenDocument, givenAddress) =>
              givenDocument === documentId && givenAddress === address
                ? Effect.succeedSome(source)
                : Effect.die(givenAddress),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses a unit the current edition does not hold', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(GetCatalogueDocumentFragmentQuery.execute(request))).toEqual(
        new CatalogueDocumentMaterialNotFound(),
      )
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(ReferenceCatalogueReader)({
            fragmentSource: () => Effect.succeedNone,
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetCatalogueDocumentFragmentQuery.execute({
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
