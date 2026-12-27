import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { TestClock } from 'effect/testing'

import * as fix from '../testing/CatalogueStubs.js'
import * as contacts from '../testing/ContactStubs.js'
import * as CheckContactRecordCommand from './CheckContactRecordCommand.js'

const running = CheckContactRecordCommand.execute({
  actorId: fix.actorId,
  record: { type: 'website', id: contacts.websiteId },
})

describe('checking a contact record without changes', () => {
  it.effect('refreshes its checked date and logs it', () => {
    const { journal, layer } = contacts.contactWorld()

    return Effect.gen(function* () {
      yield* TestClock.setTime(1000)
      yield* running

      expect(journal.entries).toContain('check website 1000')
      expect(journal.entries).toContain(`activity check_chamber_website ${contacts.websiteId}`)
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
