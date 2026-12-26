import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { OralCatalogueReader } from '../ports/OralCatalogueReader.js'
import * as ListOralCategoriesQuery from './ListOralCategoriesQuery.js'

const answer = Catalogue.answerOf('page')

const filter = {}

describe('ListOralCategoriesQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListOralCategoriesQuery.execute({
          actorId: Catalogue.editor,
          filter,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(OralCatalogueReader)({
            categories: gotFilter =>
              gotFilter === filter ? Effect.succeed(answer) : Effect.die(gotFilter),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListOralCategoriesQuery.execute({
          actorId: Catalogue.outsider,
          filter,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(OralCatalogueReader)({}))),
    ),
  )
})
