import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as EditProcessStageCommand from './EditProcessStageCommand.js'

const running = EditProcessStageCommand.execute({
  actorId: fix.actorId,
  stageId: process.stageId,
  entry: process.stageEntry,
})

describe('editing a process stage', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = process.processWorld()

    return Effect.gen(function* () {
      yield* running

      expect(journal.entries).toContain(`activity edit_process_stage ${process.stageId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { reason: 'an unknown record', options: { found: false }, error: 'ChamberRecordNotFound' },
    { reason: 'a taken order', options: { orderTaken: true }, error: 'ProcessStageOrderTaken' },
  ])('refuses $reason', ({ options, error }) => {
    const { journal, layer } = process.processWorld(options)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
