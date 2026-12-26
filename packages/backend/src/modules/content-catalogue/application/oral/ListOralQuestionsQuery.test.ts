import { describe, expect, it } from '@effect/vitest'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Effect, Layer, Ref } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { type OralCatalogueFilter, OralCatalogueReader } from '../ports/OralCatalogueReader.js'
import * as ListOralQuestionsQuery from './ListOralQuestionsQuery.js'

const answer = Catalogue.answerOf('page')

const filter = { search: 'wall' }

const inCategory = {
  categoryId: OralQuestionCategoryId.make('00000000-0000-7000-8000-000000000001'),
}

describe('ListOralQuestionsQuery', () => {
  it.effect('orders by last change unless one category is chosen', () =>
    Effect.gen(function* () {
      const asked = yield* Ref.make<ReadonlyArray<OralCatalogueFilter>>([])

      yield* Effect.gen(function* () {
        yield* ListOralQuestionsQuery.execute({
          actorId: Catalogue.editor,
          filter,
        })
        yield* ListOralQuestionsQuery.execute({
          actorId: Catalogue.editor,
          filter: inCategory,
        })
      }).pipe(
        Effect.provide(
          Layer.merge(
            Catalogue.staffAccess,
            Layer.mock(OralCatalogueReader)({
              questions: given => Ref.update(asked, all => [...all, given]).pipe(Effect.as(answer)),
            }),
          ),
        ),
      )

      expect(yield* Ref.get(asked)).toEqual([
        filter,
        { ...inCategory, sortBy: 'position', sortDirection: 'asc' },
      ])
    }),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListOralQuestionsQuery.execute({ actorId: Catalogue.outsider, filter }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(OralCatalogueReader)({}))),
    ),
  )
})
