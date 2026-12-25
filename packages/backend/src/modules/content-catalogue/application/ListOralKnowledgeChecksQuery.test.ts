import { describe, expect, it } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../testing/CataloguePorts.js'
import * as ListOralKnowledgeChecksQuery from './ListOralKnowledgeChecksQuery.js'
import { KnowledgeCheckCatalogueReader } from './ports/KnowledgeCheckCatalogueReader.js'

const answer = Catalogue.answerOf('page')

const questionId = OralQuestionId.make('00000000-0000-7000-8000-000000000001')

const page = {}

describe('ListOralKnowledgeChecksQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListOralKnowledgeChecksQuery.execute({
          actorId: Catalogue.editor,
          questionId,
          page,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(KnowledgeCheckCatalogueReader)({
            questionChecks: (gotQuestionId, gotPage) =>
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
        ListOralKnowledgeChecksQuery.execute({
          actorId: Catalogue.outsider,
          questionId,
          page,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(
        Layer.merge(Catalogue.staffAccess, Layer.mock(KnowledgeCheckCatalogueReader)({})),
      ),
    ),
  )
})
