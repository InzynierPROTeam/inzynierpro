import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as SaveStageDateCommand from './SaveStageDateCommand.js'
import { StageDateEditing } from './StageDateEditing.js'

const running = SaveStageDateCommand.execute({
  actorId: fix.actorId,
  scope: process.scope,
  entry: process.dateEntry,
})

const world = (options?: Parameters<typeof process.processWorld>[0]) => {
  const { journal, layer } = process.processWorld(options)

  return { journal, layer: StageDateEditing.layer.pipe(Layer.provideMerge(layer)) }
}

describe('saving a stage date', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* running

      expect(journal.entries).toContain(`activity save_stage_date ${process.dateId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { reason: 'an unknown record', options: { found: false }, error: 'ChamberRecordNotFound' },
  ])('refuses $reason', ({ options, error }) => {
    const { journal, layer } = world(options)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
