import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { Effect, Layer, Option, Ref } from 'effect'
import { ChamberDataWork, type ChamberDataFinding } from '~backend/modules/editorial-work/public.js'
import { ChamberDataAudit } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as CheckChamberDataCommand from './CheckChamberDataCommand.js'

const problem = {
  chamberType: 'general_chamber' as const,
  chamberId: Uuid.make('50000000-0000-7000-8000-000000000001'),
  reason: 'missing_stage_dates' as const,
  chamberName: 'PIIB',
  examSessionId: Option.none(),
}

describe('CheckChamberDataCommand', () => {
  it.effect('hands the current problems to the work queue', () =>
    Effect.gen(function* () {
      const handed = yield* Ref.make<ReadonlyArray<ChamberDataFinding>>([])

      yield* CheckChamberDataCommand.execute().pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.mock(Transaction, { run: effect => effect }),
            Layer.mock(ChamberDataAudit, { problems: Effect.succeed([problem]) }),
            Layer.mock(ChamberDataWork, {
              reconcile: findings => Ref.set(handed, findings),
            }),
          ),
        ),
      )

      expect(yield* Ref.get(handed)).toEqual([problem])
    }),
  )
})
