import { expect } from '@effect/vitest'
import { districtChamberCodes } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { DateTime, Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ManagedChamberReader } from '../../application/ports/ManagedChamberReader.js'
import * as SqlManagedChamberReader from './SqlManagedChamberReader.js'

integration('SqlManagedChamberReader', shared => {
  shared.layer(onTestDatabase(SqlManagedChamberReader.layer))(it => {
    it.effect('reads every chamber, hidden ones included, and sessions from the latest', () =>
      Effect.gen(function* () {
        const managedChamberReader = yield* ManagedChamberReader

        const generalChambers = yield* managedChamberReader.generalChambers
        const districtChambers = yield* managedChamberReader.districtChambers
        const sessions = yield* managedChamberReader.sessions
        const writtenDates = sessions.map(session => DateTime.toEpochMillis(session.writtenAt))

        expect(generalChambers.map(chamber => chamber.shortName)).toEqual(['PIIB', 'IARP'])
        expect(districtChambers).toHaveLength(districtChamberCodes.length)
        expect(writtenDates).toEqual(writtenDates.toSorted((left, right) => right - left))
      }),
    )
  })
})
