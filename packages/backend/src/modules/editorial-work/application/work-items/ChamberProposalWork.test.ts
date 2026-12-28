import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  workKindChamberUpdateProposal,
  workStatusDone,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Ref } from 'effect'

import type { WorkItem } from '../../domain/WorkItem.js'
import { idOf, itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'
import { ChamberProposalWork } from './ChamberProposalWork.js'

const world = (applied: Ref.Ref<ReadonlyArray<string>>, item: WorkItem) =>
  ChamberProposalWork.layer.pipe(
    Layer.provide(
      Layer.merge(
        Layer.mock(WorkItemRepository)({
          create: () => Effect.succeed(itemIdOf(1)),
          save: events => Ref.update(applied, all => [...all, ...events.map(event => event._tag)]),
        }),
        Layer.mock(WorkItems)({
          lock: () => Effect.succeed(item),
          apply: (_, locked, command) =>
            Ref.update(applied, all => [...all, command._tag]).pipe(Effect.as(locked)),
        }),
      ),
    ),
  )

const settle = ChamberProposalWork.use(chamberProposalWork =>
  chamberProposalWork.settle(UserId.make(idOf(2)), itemIdOf(1), workStatusDone),
)

describe('ChamberProposalWork', () => {
  it.effect('opens an item about the chamber', () =>
    Effect.gen(function* () {
      const applied = yield* Ref.make<ReadonlyArray<string>>([])

      const id = yield* ChamberProposalWork.use(chamberProposalWork =>
        chamberProposalWork.open({ type: 'general_chamber', id: idOf(3), name: 'PIIB' }),
      ).pipe(Effect.provide(world(applied, itemOf())))

      expect(id).toBe(itemIdOf(1))
      expect(yield* Ref.get(applied)).toEqual(['TargetAdded'])
    }),
  )

  it.effect.each([
    { reason: 'an item of another kind', item: itemOf(), error: 'WorkItemNotFound' },
    {
      reason: 'a closed item',
      item: itemOf({ kind: workKindChamberUpdateProposal, status: 'done' }),
      error: 'WorkChangeRefused',
    },
  ])('refuses to settle $reason', ({ item, error }) =>
    Effect.gen(function* () {
      const applied = yield* Ref.make<ReadonlyArray<string>>([])

      const failure = yield* Effect.flip(settle).pipe(Effect.provide(world(applied, item)))

      expect(failure._tag).toBe(error)
      expect(yield* Ref.get(applied)).toEqual([])
    }),
  )

  it.effect('settles an open proposal', () =>
    Effect.gen(function* () {
      const applied = yield* Ref.make<ReadonlyArray<string>>([])

      yield* settle.pipe(
        Effect.provide(world(applied, itemOf({ kind: workKindChamberUpdateProposal }))),
      )

      expect(yield* Ref.get(applied)).toEqual(['Settle'])
    }),
  )
})
