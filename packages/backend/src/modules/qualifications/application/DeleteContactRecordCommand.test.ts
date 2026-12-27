import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { TestClock } from 'effect/testing'

import * as fix from '../testing/CatalogueStubs.js'
import * as contacts from '../testing/ContactStubs.js'
import * as DeleteContactRecordCommand from './DeleteContactRecordCommand.js'

const running = DeleteContactRecordCommand.execute({
  actorId: fix.actorId,
  record: { type: 'office', id: contacts.officeId },
})

describe('deleting a contact record', () => {
  it.effect('deletes it and leaves the trace in the activity log', () => {
    const { journal, layer } = contacts.contactWorld()

    return Effect.gen(function* () {
      yield* TestClock.setTime(1000)
      yield* running

      expect(journal.entries).toContain('delete office')
      expect(journal.entries).toContain(`activity delete_chamber_office ${contacts.officeId}`)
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
