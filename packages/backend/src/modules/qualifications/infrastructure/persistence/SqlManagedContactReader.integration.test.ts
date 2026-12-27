import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ManagedContactReader } from '../../application/ports/ManagedContactReader.js'
import * as SqlManagedContactReader from './SqlManagedContactReader.js'

const seeded = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')

integration('SqlManagedContactReader', shared => {
  shared.layer(onTestDatabase(SqlManagedContactReader.layer))(it => {
    it.effect('reads the offices of a chamber with their phones and e-mails', () =>
      Effect.gen(function* () {
        const managedContactReader = yield* ManagedContactReader

        const { offices } = yield* managedContactReader.contacts({ kind: 'district', id: seeded })

        expect(offices.length).toBeGreaterThan(0)
        expect(offices.flatMap(office => office.phones).length).toBeGreaterThan(0)
      }),
    )
  })
})
