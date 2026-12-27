import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as CreateProcessStageCommand from './CreateProcessStageCommand.js'

const running = CreateProcessStageCommand.execute({
  actorId: fix.actorId,
  generalChamberId: process.chamberId,
  code: process.stageCode,
  entry: process.stageEntry,
})

describe('adding a process stage', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = process.processWorld()

    return Effect.gen(function* () {
      yield* running

      expect(journal.entries).toContain(`activity create_process_stage ${process.stageId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { reason: 'an unknown record', options: { found: false }, error: 'ChamberRecordNotFound' },
    { reason: 'a taken code', options: { codeTaken: true }, error: 'ProcessStageCodeTaken' },
    { reason: 'a taken order', options: { orderTaken: true }, error: 'ProcessStageOrderTaken' },
  ])('refuses $reason', ({ options, error }) => {
    const { journal, layer } = process.processWorld(options)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
