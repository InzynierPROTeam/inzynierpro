import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { ReferenceCatalogueReader } from '../ports/ReferenceCatalogueReader.js'
import * as ListContentDocumentsQuery from './ListContentDocumentsQuery.js'

const answer = Catalogue.answerOf('page')

const filter = {}

describe('ListContentDocumentsQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListContentDocumentsQuery.execute({
          actorId: Catalogue.editor,
          filter,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(ReferenceCatalogueReader)({
            documents: gotFilter =>
              gotFilter === filter ? Effect.succeed(answer) : Effect.die(gotFilter),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListContentDocumentsQuery.execute({
          actorId: Catalogue.outsider,
          filter,
        }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(ReferenceCatalogueReader)({}))),
    ),
  )
})
