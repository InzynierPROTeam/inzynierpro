import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Ref } from 'effect'
import { ChamberDataWork } from '~backend/modules/editorial-work/public.js'
import { ChamberDataAudit } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ChamberDataCheckHandler from './ChamberDataCheckHandler.js'

describe('ChamberDataCheckHandler', () => {
  it.effect('runs the check', () =>
    Effect.gen(function* () {
      const runs = yield* Ref.make(0)

      yield* ChamberDataCheckHandler.handle().pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.mock(Transaction, { run: effect => effect }),
            Layer.mock(ChamberDataAudit, { problems: Effect.succeed([]) }),
            Layer.mock(ChamberDataWork, {
              reconcile: () => Ref.update(runs, count => count + 1),
            }),
          ),
        ),
      )

      expect(yield* Ref.get(runs)).toBe(1)
    }),
  )
})
