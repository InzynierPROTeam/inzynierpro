import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'
import * as SearchMaterialQuery from './SearchMaterialQuery.js'

const answer = Catalogue.answerOf('page')

const filter = { search: 'wykop', kind: 'fragment' }

describe('SearchMaterialQuery', () => {
  it.effect('hands on what the reader found', () =>
    Effect.gen(function* () {
      expect(yield* SearchMaterialQuery.execute({ actorId: Catalogue.editor, filter })).toBe(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(ReferenceCatalogueReader)({ ranked: () => Effect.succeed(answer) }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        SearchMaterialQuery.execute({ actorId: Catalogue.outsider, filter }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(ReferenceCatalogueReader)({}))),
    ),
  )
})
