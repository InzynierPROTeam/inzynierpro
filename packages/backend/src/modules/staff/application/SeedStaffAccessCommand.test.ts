import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as StaffPorts from '../testing/StaffPorts.js'
import * as SeedStaffAccessCommand from './SeedStaffAccessCommand.js'

describe('SeedStaffAccessCommand', () => {
  it.effect('gives access as the seed in one locked transaction, with no activity', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* SeedStaffAccessCommand.execute({
        userId: StaffPorts.learner,
        access: StaffPorts.adminAccess,
      })

      expect(journal.entries).toEqual([
        'begin',
        'lock',
        'role learner admin',
        'added admin by seed',
        'commit',
      ])
    }).pipe(Effect.provide(StaffPorts.staffPorts(journal)))
  })
})
