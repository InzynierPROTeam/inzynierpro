import { describe, expect, it } from '@effect/vitest'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'
import * as GetWrittenQuestionQuery from './GetWrittenQuestionQuery.js'

const answer = Catalogue.answerOf('found')

const questionId = WrittenQuestionId.make('00000000-0000-7000-8000-000000000001')

describe('GetWrittenQuestionQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* GetWrittenQuestionQuery.execute({
          actorId: Catalogue.editor,
          questionId,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(WrittenCatalogueReader)({
            question: gotQuestionId =>
              gotQuestionId === questionId ? Effect.succeedSome(answer) : Effect.die(gotQuestionId),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses what the catalogue does not hold', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetWrittenQuestionQuery.execute({
          actorId: Catalogue.editor,
          questionId,
        }),
      )

      expect(failure).toEqual(new CatalogueQuestionNotFound())
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(WrittenCatalogueReader)({
            question: () => Effect.succeedNone,
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetWrittenQuestionQuery.execute({
          actorId: Catalogue.outsider,
          questionId,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(WrittenCatalogueReader)({}))),
    ),
  )
})
