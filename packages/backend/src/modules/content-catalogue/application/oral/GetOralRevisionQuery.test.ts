import { describe, expect, it } from '@effect/vitest'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { OralCatalogueReader } from '../ports/OralCatalogueReader.js'
import * as GetOralRevisionQuery from './GetOralRevisionQuery.js'

const answer = Catalogue.answerOf('found')

const questionId = OralQuestionId.make('00000000-0000-7000-8000-000000000001')

const revisionId = OralRevisionId.make('00000000-0000-7000-8000-000000000002')

describe('GetOralRevisionQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* GetOralRevisionQuery.execute({
          actorId: Catalogue.editor,
          questionId,
          revisionId,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(OralCatalogueReader)({
            revision: (gotQuestionId, gotRevisionId) =>
              gotQuestionId === questionId && gotRevisionId === revisionId
                ? Effect.succeedSome(answer)
                : Effect.die(gotQuestionId),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses what the catalogue does not hold', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetOralRevisionQuery.execute({
          actorId: Catalogue.editor,
          questionId,
          revisionId,
        }),
      )

      expect(failure).toEqual(new CatalogueQuestionNotFound())
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(OralCatalogueReader)({
            revision: () => Effect.succeedNone,
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetOralRevisionQuery.execute({
          actorId: Catalogue.outsider,
          questionId,
          revisionId,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(OralCatalogueReader)({}))),
    ),
  )
})
