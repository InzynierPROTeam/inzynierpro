import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { WorkChangeRefused } from '../../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as Ports from '../../testing/WorkItemPorts.js'
import { itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import * as AssignWorkItemCommand from './AssignWorkItemCommand.js'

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

const change = { actorId: Ports.editor, itemId: item.id, assigneeId: Option.some(Ports.editor) }

describe('AssignWorkItemCommand', () => {
  it.effect('changes the locked item and records the activity in one transaction', () => {
    const { journal, stored, layer } = scenario()

    return Effect.gen(function* () {
      yield* AssignWorkItemCommand.execute(change)

      expect(yield* stored.saved).toEqual([
        WorkItemEvent.Assigned({ itemId: item.id, assigneeId: change.assigneeId }),
      ])
      expect(journal.entries).toEqual([
        'begin',
        'check work_items:handle',
        'lock targets',
        'lock item',
        `history assignment by ${Ports.editor}`,
        `activity assign_work ${item.id}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('records nothing for an item that does not exist', () => {
    const { journal, stored, layer } = scenario()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        AssignWorkItemCommand.execute({ ...change, itemId: itemIdOf(2) }),
      )

      expect(failure).toEqual(new WorkItemNotFound())
      expect(yield* stored.saved).toEqual([])
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
  it.effect('refuses an assignee who may not handle work', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        AssignWorkItemCommand.execute({ ...change, assigneeId: Option.some(Ports.outsider) }),
      )

      expect(failure).toEqual(new WorkChangeRefused({ reason: 'assignee_cannot_handle' }))
      expect(yield* stored.saved).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
