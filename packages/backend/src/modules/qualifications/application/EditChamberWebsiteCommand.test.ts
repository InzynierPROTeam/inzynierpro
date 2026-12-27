import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { TestClock } from 'effect/testing'

import * as fix from '../testing/CatalogueStubs.js'
import * as contacts from '../testing/ContactStubs.js'
import * as EditChamberWebsiteCommand from './EditChamberWebsiteCommand.js'

const running = EditChamberWebsiteCommand.execute({
  actorId: fix.actorId,
  websiteId: contacts.websiteId,
  entry: contacts.websiteEntry,
})

describe('editing a chamber website', () => {
  it.effect('saves it as checked now and logs it', () => {
    const { journal, layer } = contacts.contactWorld()

    return Effect.gen(function* () {
      yield* TestClock.setTime(1000)
      yield* running

      expect(journal.entries).toContain('save website 1000')
      expect(journal.entries).toContain(`activity edit_chamber_website ${contacts.websiteId}`)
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
