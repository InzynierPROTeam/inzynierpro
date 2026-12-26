import { describe, expect, it } from '@effect/vitest'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { CatalogueQuestionNotFound } from '../ContentCatalogueApplicationErrors.js'
import { WrittenCatalogueReader } from '../ports/WrittenCatalogueReader.js'
import * as GetWrittenRevisionQuery from './GetWrittenRevisionQuery.js'

const answer = Catalogue.answerOf('found')

const questionId = WrittenQuestionId.make('00000000-0000-7000-8000-000000000001')

const revisionId = QuestionRevisionId.make('00000000-0000-7000-8000-000000000002')

describe('GetWrittenRevisionQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* GetWrittenRevisionQuery.execute({
          actorId: Catalogue.editor,
          questionId,
          revisionId,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(WrittenCatalogueReader)({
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
        GetWrittenRevisionQuery.execute({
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
          Layer.mock(WrittenCatalogueReader)({
            revision: () => Effect.succeedNone,
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetWrittenRevisionQuery.execute({
          actorId: Catalogue.outsider,
          questionId,
          revisionId,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(WrittenCatalogueReader)({}))),
    ),
  )
})
