import { describe, expect, it } from '@effect/vitest'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'
import * as ListWrittenPathChangesQuery from './ListWrittenPathChangesQuery.js'

const answer = Catalogue.answerOf('page')

const questionId = WrittenQuestionId.make('00000000-0000-7000-8000-000000000001')

const page = {}

describe('ListWrittenPathChangesQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListWrittenPathChangesQuery.execute({
          actorId: Catalogue.editor,
          questionId,
          page,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(WrittenCatalogueReader)({
            pathChanges: (gotQuestionId, gotPage) =>
              gotQuestionId === questionId && gotPage === page
                ? Effect.succeed(answer)
                : Effect.die(gotQuestionId),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListWrittenPathChangesQuery.execute({
          actorId: Catalogue.outsider,
          questionId,
          page,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(WrittenCatalogueReader)({}))),
    ),
  )
})
