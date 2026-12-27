import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QualificationDirectoryReader } from '../../application/ports/QualificationDirectoryReader.js'
import * as Qualifications from '../../layers.js'

integration('SqlQualificationDirectoryReader', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('lists the chambers, their sessions and every path with its codes', () =>
      Effect.gen(function* () {
        const qualificationDirectoryReader = yield* QualificationDirectoryReader
        const chambers = yield* qualificationDirectoryReader.chambers
        const sessions = yield* qualificationDirectoryReader.sessions
        const paths = yield* qualificationDirectoryReader.paths
        const chamberIds = chambers.map(chamber => chamber.id)

        expect(chambers.map(chamber => chamber.shortName)).toEqual(['PIIB', 'IARP'])
        expect(chambers.map(chamber => chamber.code)).toEqual(['piib', 'iarp'])
        expect(sessions.every(session => chamberIds.includes(session.generalChamberId))).toBe(true)
        expect(
          paths.filter(path => path.specialization.code === 'architektoniczna').length,
        ).toBeGreaterThan(0)
        expect(sessions.length).toBeGreaterThan(0)
      }),
    )
  })
})
