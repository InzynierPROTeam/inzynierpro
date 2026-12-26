import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'
import * as ListWrittenQuestionsQuery from './ListWrittenQuestionsQuery.js'

const answer = Catalogue.answerOf('page')

const filter = {}

describe('ListWrittenQuestionsQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListWrittenQuestionsQuery.execute({
          actorId: Catalogue.editor,
          filter,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(WrittenCatalogueReader)({
            questions: gotFilter =>
              gotFilter === filter ? Effect.succeed(answer) : Effect.die(gotFilter),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListWrittenQuestionsQuery.execute({
          actorId: Catalogue.outsider,
          filter,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(WrittenCatalogueReader)({}))),
    ),
  )
})
