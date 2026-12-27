import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as DeleteStageDateCommand from './DeleteStageDateCommand.js'

const running = DeleteStageDateCommand.execute({ actorId: fix.actorId, dateId: process.dateId })

describe('deleting a stage date', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = process.processWorld()

    return Effect.gen(function* () {
      yield* running

      expect(journal.entries).toContain(`activity delete_stage_date ${process.dateId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { reason: 'an unknown record', options: { found: false }, error: 'ChamberRecordNotFound' },
  ])('refuses $reason', ({ options, error }) => {
    const { journal, layer } = process.processWorld(options)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
