import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as StaffPorts from '../testing/StaffPorts.js'
import { StaffSeedAccess } from './StaffSeedAccess.js'

describe('StaffSeedAccess', () => {
  it.effect('gives access as the seed, which leaves no activity', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const staffSeedAccess = yield* StaffSeedAccess

      yield* staffSeedAccess.grant(StaffPorts.learner, StaffPorts.adminAccess)

      expect(journal.entries).toEqual(['role learner admin', 'added admin by seed'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })
})
