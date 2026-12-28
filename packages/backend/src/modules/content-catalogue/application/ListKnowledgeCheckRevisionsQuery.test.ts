import { describe, expect, it } from '@effect/vitest'
import { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../testing/CataloguePorts.js'
import * as ListKnowledgeCheckRevisionsQuery from './ListKnowledgeCheckRevisionsQuery.js'
import { KnowledgeCheckCatalogueReader } from './ports/KnowledgeCheckCatalogueReader.js'

const answer = Catalogue.answerOf('page')

const check = {
  questionId: OralQuestionId.make('00000000-0000-7000-8000-000000000001'),
  checkId: OralKnowledgeCheckId.make('00000000-0000-7000-8000-000000000002'),
}

const page = {}

describe('ListKnowledgeCheckRevisionsQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListKnowledgeCheckRevisionsQuery.execute({
          actorId: Catalogue.editor,
          check,
          page,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(KnowledgeCheckCatalogueReader)({
            publishedRevisions: (gotCheck, gotPage) =>
              gotCheck === check && gotPage === page
                ? Effect.succeed(answer)
                : Effect.die(gotCheck),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListKnowledgeCheckRevisionsQuery.execute({
          actorId: Catalogue.outsider,
          check,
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
