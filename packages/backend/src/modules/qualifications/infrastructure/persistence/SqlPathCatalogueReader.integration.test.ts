import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PathCatalogueReader } from '../../application/ports/PathCatalogueReader.js'
import * as Qualifications from '../../layers.js'

integration('the path catalogue reader', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('lists every entry and path with the number of its assignments', () =>
      Effect.gen(function* () {
        const catalogue = yield* PathCatalogueReader.use(reader => reader.catalogue)

        expect(catalogue.specializations).not.toEqual([])
        expect(catalogue.kinds).not.toEqual([])
        expect(catalogue.scopes).not.toEqual([])
        expect(catalogue.paths[0]?.assignmentCount).toEqual(expect.any(Number))
      }),
    )
  })
})
