import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option, Ref } from 'effect'

import { ChamberDataCheckRepository } from '../ports/ChamberDataCheckRepository.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'
import { ChamberDataWork } from './ChamberDataWork.js'

const itemId = WorkItemId.make('70000000-0000-7000-8000-000000000001')

const finding = {
  chamberType: 'general_chamber' as const,
  chamberId: Uuid.make('50000000-0000-7000-8000-000000000001'),
  reason: 'stale_contacts' as const,
  chamberName: 'PIIB',
  examSessionId: Option.none(),
}

describe('ChamberDataWork', () => {
  it.effect('opens an item named after the chamber', () =>
    Effect.gen(function* () {
      const titles = yield* Ref.make<ReadonlyArray<string>>([])

      const layer = ChamberDataWork.layer.pipe(
        Layer.provide(
          Layer.mergeAll(
            Layer.mock(ChamberDataCheckRepository, {
              lockOpen: Effect.succeed([]),
              add: () => Effect.void,
            }),
            Layer.mock(WorkItemRepository, {
              create: item =>
                Ref.update(titles, all => [...all, Option.getOrThrow(item.title)]).pipe(
                  Effect.as(itemId),
                ),
              save: () => Effect.void,
            }),
            Layer.mock(WorkItems, {}),
          ),
        ),
      )

      yield* ChamberDataWork.use(work => work.reconcile([finding])).pipe(Effect.provide(layer))

      expect(yield* Ref.get(titles)).toEqual(['PIIB'])
    }),
  )
})
