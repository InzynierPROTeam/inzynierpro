import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { WorkItemCommand } from '../domain/WorkItemDecider.js'
import { WorkChangeRefused } from '../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../domain/WorkItemEvent.js'
import * as Ports from '../testing/WorkItemPorts.js'
import { idOf, itemIdOf, itemOf } from '../testing/WorkItemSamples.js'
import { WorkItemNotFound } from './EditorialWorkApplicationErrors.js'
import { WorkItemRepository } from './ports/WorkItemRepository.js'
import { WorkItems } from './WorkItems.js'

const item = itemOf()
const task = itemOf({ id: itemIdOf(2), kind: 'task' })
const closed = itemOf({ id: itemIdOf(3), status: 'done' })
const revisionId = idOf(60)
const fix = { questionId: idOf(50), revisionId }

const scenario = ({
  links = [item.id],
  about = [item.id],
}: {
  links?: ReadonlyArray<typeof item.id>
  about?: ReadonlyArray<typeof item.id>
} = {}) => {
  const journal = makeJournal()
  const stored = Ports.makeStoredItems(journal, [item, task, closed])

  return {
    journal,
    stored,
    layer: Ports.workItemsOver(
      Layer.mock(WorkItemRepository)({
        ...stored.methods,
        findFixLinks: () => Effect.succeed(links),
        lockTargetsOfQuestion: () => journal.note('lock question targets'),
        findActiveItemsAbout: () => Effect.succeed(about),
      }),
    ),
  }
}

const publishedOn = (saved: ReadonlyArray<WorkItemEvent>) =>
  saved.map(event => (WorkItemEvent.$is('FixPublished')(event) ? event.itemId : event._tag))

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
        workItems.apply(
          Option.none(),
          item,
          WorkItemCommand.Settle({ status: 'done', reason: Option.none() }),
        ),
      )

      expect(failure).toEqual(new WorkChangeRefused({ reason: 'transition_not_allowed' }))
      expect(yield* stored.saved).toEqual([])
    }).pipe(Effect.provide(layer))
  })

  it.effect('publishes the fix and names the item only to someone who handles work', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.publishFix(Ports.editor, fix)).toEqual(Option.some(item.id))
      expect(yield* workItems.publishFix(Ports.outsider, fix)).toEqual(Option.none())
      expect(publishedOn(yield* stored.saved)).toEqual([item.id, item.id])
    }).pipe(Effect.provide(layer))
  })

  it.effect('records the fix on every open item of the question, after locking them', () => {
    const { journal, stored, layer } = scenario({
      links: [item.id],
      about: [item.id, task.id, closed.id],
    })

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.publishFix(Ports.editor, fix)).toEqual(Option.some(item.id))
      expect(publishedOn(yield* stored.saved)).toEqual([item.id, task.id])
      expect(journal.entries.indexOf('lock question targets')).toBeLessThan(
        journal.entries.indexOf('lock item'),
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('records the fix on the others when the item it was opened from is closed', () => {
    const { stored, layer } = scenario({ links: [closed.id], about: [task.id] })

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.publishFix(Ports.editor, fix)).toEqual(Option.none())
      expect(publishedOn(yield* stored.saved)).toEqual([task.id])
    }).pipe(Effect.provide(layer))
  })

  it.effect('publishes nothing for a revision that fixes no item', () => {
    const { stored, layer } = scenario({ links: [] })

    return Effect.gen(function* () {
      const workItems = yield* WorkItems

      expect(yield* workItems.publishFix(Ports.editor, fix)).toEqual(Option.none())
      expect(yield* stored.saved).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
