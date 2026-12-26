import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as Catalogue from '../../testing/CataloguePorts.js'
import { OralCatalogueReader } from '../ports/OralCatalogueReader.js'
import * as ListOralChambersQuery from './ListOralChambersQuery.js'

const answer = Catalogue.answerOf('page')

const filter = {}

describe('ListOralChambersQuery', () => {
  it.effect('answers a member with content access', () =>
    Effect.gen(function* () {
      expect(
        yield* ListOralChambersQuery.execute({
          actorId: Catalogue.editor,
          filter,
        }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Catalogue.staffAccess,
          Layer.mock(OralCatalogueReader)({
            chambers: gotFilter =>
              gotFilter === filter ? Effect.succeed(answer) : Effect.die(gotFilter),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListOralChambersQuery.execute({ actorId: Catalogue.outsider, filter }),
      )

      expect(failure).toEqual(Catalogue.refusal)
    }).pipe(
      Effect.provide(Layer.merge(Catalogue.staffAccess, Layer.mock(OralCatalogueReader)({}))),
    ),
  )
})
