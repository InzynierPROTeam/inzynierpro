import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import { actorId, itemId, processingStubs, redactionId } from '../testing/ProcessingStubs.js'
import * as RestoreFieldCommand from './RestoreFieldCommand.js'

const restore = RestoreFieldCommand.execute({ actorId, itemId, redactionId })

describe('RestoreFieldCommand', () => {
  it.effect('shows the field again and records it on the item', () => {
    const { entries, layer } = processingStubs()

    return Effect.gen(function* () {
      yield* restore

      expect(entries).toEqual([
        'begin',
        'check work_items:handle',
        `lock ${itemId}`,
        'restore',
        'RecordRestoration',
        `activity restore_field ${itemId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses when there is nothing left to restore', () => {
    const { entries, layer } = processingStubs({ redactable: false })

    return Effect.gen(function* () {
      expect(yield* Effect.flip(restore)).toMatchObject({ reason: 'nothing_to_restore' })
      expect(entries).not.toContain('RecordRestoration')
      expect(entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
