import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { TestClock } from 'effect/testing'

import * as fix from '../testing/CatalogueStubs.js'
import * as contacts from '../testing/ContactStubs.js'
import * as CheckChamberContactsCommand from './CheckChamberContactsCommand.js'

const running = CheckChamberContactsCommand.execute({ actorId: fix.actorId, owner: contacts.owner })

describe('checking all contacts of a chamber without changes', () => {
  it.effect('refreshes their checked date and logs it', () => {
    const { journal, layer } = contacts.contactWorld()

    return Effect.gen(function* () {
      yield* TestClock.setTime(1000)
      yield* running

      expect(journal.entries).toContain('check chamber 1000')
      expect(journal.entries).toContain(`activity check_chamber_contacts ${contacts.owner.id}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a record that does not exist', () => {
    const { journal, layer } = contacts.contactWorld({ found: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe('ChamberRecordNotFound')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
