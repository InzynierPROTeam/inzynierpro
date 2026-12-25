import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../testing/CataloguePorts.js'
import * as ListKnowledgeChecksQuery from './ListKnowledgeChecksQuery.js'
import { KnowledgeCheckCatalogueReader } from './ports/KnowledgeCheckCatalogueReader.js'

const answer = Catalogue.answerOf('page')

const filter = {}

describe('ListKnowledgeChecksQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListKnowledgeChecksQuery.execute({
          actorId: Catalogue.editor,
          filter,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(KnowledgeCheckCatalogueReader)({
            checks: gotFilter =>
              gotFilter === filter ? Effect.succeed(answer) : Effect.die(gotFilter),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListKnowledgeChecksQuery.execute({
          actorId: Catalogue.outsider,
          filter,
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
