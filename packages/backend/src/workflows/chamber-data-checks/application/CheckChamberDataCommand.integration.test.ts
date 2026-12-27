import { expect } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { workKindChamberDataCheck } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect } from 'effect'
import { TestClock } from 'effect/testing'
import { commands } from '~backend/layers.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as CheckChamberDataCommand from './CheckChamberDataCommand.js'

const checkOn = (day: string) =>
  TestClock.setTime(DateTime.toEpochMillis(DateTime.makeUnsafe(day))).pipe(
    Effect.andThen(CheckChamberDataCommand.execute()),
    Effect.provide(TestClock.layer()),
  )

integration('CheckChamberDataCommand', shared => {
  shared.layer(onTestDatabase(commands))(it => {
    it.effect('opens each problem once and closes it when it no longer holds', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [workItemsHandlePermission],
        })

        const checks = Effect.map(
          client.WorkItems.ListWorkItems({
            query: { kind: workKindChamberDataCheck, status: 'active' },
          }),
          page => page.data.map(item => item.id),
        )

        yield* checkOn('2100-01-01T00:00:00.000Z')
        const stale = yield* checks

        yield* checkOn('2100-01-02T00:00:00.000Z')
        const again = yield* checks

        yield* checkOn('2026-11-27T00:00:00.000Z')
        const fresh = yield* checks

        expect(stale.length).toBeGreaterThan(0)
        expect(again).toEqual(stale)
        expect(fresh.filter(id => stale.includes(id))).toEqual([])
      }),
    )
  })
})
