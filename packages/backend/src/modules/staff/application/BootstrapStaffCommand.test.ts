import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as StaffPorts from '../testing/StaffPorts.js'
import * as BootstrapStaffCommand from './BootstrapStaffCommand.js'
import { StaffAccountNotFound, StaffAlreadyBootstrapped } from './StaffApplicationErrors.js'

describe('BootstrapStaffCommand', () => {
  it.effect('makes the account of the address the first admin', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* BootstrapStaffCommand.execute(StaffPorts.emailOf('learner'))).toEqual({
        userId: StaffPorts.learner,
      })
      expect(journal.entries).toEqual([
        'begin',
        'lock',
        'role learner admin',
        'added admin by bootstrap',
        'activity bootstrap_staff by bootstrap',
        'commit',
      ])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal, { hasAdmin: false })))
  })

  it.effect.each([
    {
      situation: 'once an admin exists',
      name: 'learner',
      hasAdmin: true,
      refusal: new StaffAlreadyBootstrapped(),
    },
    {
      situation: 'for an address no account uses',
      name: 'nobody',
      hasAdmin: false,
      refusal: new StaffAccountNotFound(),
    },
  ])('writes nothing $situation', ({ name, hasAdmin, refusal }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* Effect.flip(BootstrapStaffCommand.execute(StaffPorts.emailOf(name)))).toEqual(
        refusal,
      )
      expect(journal.entries).toEqual(['begin', 'lock', 'rollback'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal, { hasAdmin })))
  })
})
