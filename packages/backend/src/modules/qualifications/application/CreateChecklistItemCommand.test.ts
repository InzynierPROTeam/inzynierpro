import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as CreateChecklistItemCommand from './CreateChecklistItemCommand.js'

const running = CreateChecklistItemCommand.execute({
  actorId: fix.actorId,
  generalChamberId: process.chamberId,
  entry: process.itemEntry,
})

describe('adding a checklist item', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = process.processWorld()

    return Effect.gen(function* () {
      yield* running

      expect(journal.entries).toContain(`activity create_checklist_item ${process.itemId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { reason: 'an unknown record', options: { found: false }, error: 'ChamberRecordNotFound' },
    { reason: 'a taken order', options: { orderTaken: true }, error: 'ChecklistOrderTaken' },
  ])('refuses $reason', ({ options, error }) => {
    const { journal, layer } = process.processWorld(options)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
