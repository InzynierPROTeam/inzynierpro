import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as Ports from '../../testing/WorkItemPorts.js'
import { itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import * as PrioritizeWorkItemCommand from './PrioritizeWorkItemCommand.js'

const item = itemOf()

const scenario = () => {
  const journal = makeJournal()
  const stored = Ports.makeStoredItems(journal, [item])

  return {
    journal,
    stored,
    layer: Layer.mergeAll(
      journal.transaction,
      Ports.staffChanges(journal),
      Ports.workItemsOver(stored.repository),
    ),
  }
}

const change = { actorId: Ports.editor, itemId: item.id, priority: 'high' as const }

describe('PrioritizeWorkItemCommand', () => {
  it.effect('changes the locked item and records the activity in one transaction', () => {
    const { journal, stored, layer } = scenario()

    return Effect.gen(function* () {
      yield* PrioritizeWorkItemCommand.execute(change)

      expect(yield* stored.saved).toEqual([
        WorkItemEvent.Prioritized({ itemId: item.id, priority: 'high' }),
      ])
      expect(journal.entries).toEqual([
        'begin',
        'check work_items:handle',
        'lock targets',
        'lock item',
        `history priority by ${Ports.editor}`,
        `activity prioritize_work ${item.id}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('records nothing for an item that does not exist', () => {
    const { journal, stored, layer } = scenario()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        PrioritizeWorkItemCommand.execute({ ...change, itemId: itemIdOf(2) }),
      )

      expect(failure).toEqual(new WorkItemNotFound())
      expect(yield* stored.saved).toEqual([])
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
