import { expect } from '@effect/vitest'
import { DateTime, Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChamberDataReader } from '../../application/ports/ChamberDataReader.js'
import * as SqlChamberDataReader from './SqlChamberDataReader.js'

integration('SqlChamberDataReader', shared => {
  shared.layer(onTestDatabase(SqlChamberDataReader.layer))(it => {
    it.effect('reads contact checks and the sessions still ahead', () =>
      Effect.gen(function* () {
        const chamberDataReader = yield* ChamberDataReader

        const { contacts, sessions } = yield* chamberDataReader.facts(
          DateTime.makeUnsafe('2020-01-01T00:00:00.000Z'),
        )

        const later = yield* chamberDataReader.facts(
          DateTime.makeUnsafe('2100-01-01T00:00:00.000Z'),
        )

        expect(contacts.length).toBeGreaterThan(0)
        expect(sessions.length).toBeGreaterThan(0)
        expect(sessions.every(session => session.unconfirmedStageDates <= session.stageDates)).toBe(
          true,
        )
        expect(later.sessions).toEqual([])
      }),
    )
  })
})
