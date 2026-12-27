import { expect } from '@effect/vitest'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChamberDataCheckReader } from '../../application/ports/ChamberDataCheckReader.js'
import * as SqlChamberDataCheckReader from './SqlChamberDataCheckReader.js'

integration('SqlChamberDataCheckReader', shared => {
  shared.layer(onTestDatabase(SqlChamberDataCheckReader.layer))(it => {
    it.effect('finds nothing for an item that checks no chamber', () =>
      Effect.gen(function* () {
        const chamberDataCheckReader = yield* ChamberDataCheckReader

        const found = yield* chamberDataCheckReader.find(
          WorkItemId.make('70000000-0000-7000-8000-000000000001'),
        )

        expect(found).toEqual(Option.none())
      }),
    )
  })
})
