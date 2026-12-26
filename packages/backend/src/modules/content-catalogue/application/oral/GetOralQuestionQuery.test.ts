import { describe, expect, it } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { OralCatalogueReader } from '../ports/OralCatalogueReader.js'
import * as GetOralQuestionQuery from './GetOralQuestionQuery.js'

const answer = Catalogue.answerOf('found')

const questionId = OralQuestionId.make('00000000-0000-7000-8000-000000000001')

describe('GetOralQuestionQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* GetOralQuestionQuery.execute({
          actorId: Catalogue.editor,
          questionId,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(OralCatalogueReader)({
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
        GetOralQuestionQuery.execute({ actorId: Catalogue.editor, questionId }),
      )

      expect(failure).toEqual(new CatalogueQuestionNotFound())
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(OralCatalogueReader)({
            question: () => Effect.succeedNone,
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetOralQuestionQuery.execute({
          actorId: Catalogue.outsider,
          questionId,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(OralCatalogueReader)({}))),
    ),
  )
})
