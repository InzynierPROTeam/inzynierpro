import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkChangeRefused } from '../../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as Ports from '../../testing/WorkItemPorts.js'
import { idOf, itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from './WorkItems.js'

const item = itemOf()
const revisionId = idOf(60)

const scenario = (latestFix = Option.some(item.id)) => {
  const journal = makeJournal()
  const stored = Ports.makeStoredItems(journal, [item])

  return {
    journal,
    stored,
    layer: Ports.workItemsOver(
      Layer.mock(WorkItemRepository)({
        ...stored.methods,
        findLatestFix: () => Effect.succeed(latestFix),
      }),
    ),
  }
}

describe('WorkItems', () => {
  it.effect('locks the targets before the item and names a missing one', () => {
    const { journal, layer } = scenario()

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.lock(item.id)).toEqual(item)
      expect(journal.entries).toEqual(['lock targets', 'lock item'])
      expect(yield* Effect.flip(workItems.lock(itemIdOf(7)))).toEqual(new WorkItemNotFound())
    }).pipe(Effect.provide(layer))
  })

  it.effect('saves what was decided and answers the changed item', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      const changed = yield* workItems.apply(
        Option.none(),
        item,
        WorkItemCommand.Prioritize({ priority: 'high' }),
      )

      expect(changed).toEqual({ ...item, priority: 'high' })
      expect(yield* stored.saved).toEqual([
        WorkItemEvent.Prioritized({ itemId: item.id, priority: 'high' }),
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('saves nothing for a refused change', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      const failure = yield* Effect.flip(
        workItems.apply(Option.none(), item, WorkItemCommand.Settle({ status: 'done' })),
      )

      expect(failure).toEqual(new WorkChangeRefused({ reason: 'transition_not_allowed' }))
      expect(yield* stored.saved).toEqual([])
    }).pipe(Effect.provide(layer))
  })

  it.effect('publishes the fix and names the item only to someone who handles work', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.publishFix(Ports.editor, revisionId)).toEqual(Option.some(item.id))
      expect(yield* workItems.publishFix(Ports.outsider, revisionId)).toEqual(Option.none())
      expect((yield* stored.saved).map(event => event._tag)).toEqual([
        'FixPublished',
        'FixPublished',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('publishes nothing for a revision that fixes no item', () => {
    const { stored, layer } = scenario(Option.none())

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.publishFix(Ports.editor, revisionId)).toEqual(Option.none())
      expect(yield* stored.saved).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
