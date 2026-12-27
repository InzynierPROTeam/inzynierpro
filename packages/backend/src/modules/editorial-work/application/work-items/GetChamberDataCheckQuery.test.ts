import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { ChamberDataCheckReader } from '../ports/ChamberDataCheckReader.js'
import * as GetChamberDataCheckQuery from './GetChamberDataCheckQuery.js'

const input = {
  actorId: UserId.make('10000000-0000-7000-8000-000000000001'),
  itemId: WorkItemId.make('70000000-0000-7000-8000-000000000001'),
}

const check = {
  chamberType: 'district_chamber' as const,
  chamberId: Uuid.make('51000000-0000-7000-8000-000000000001'),
  reason: 'stale_contacts' as const,
  examSessionId: Option.none(),
}

const world = (found: boolean) =>
  Layer.mergeAll(
    Layer.mock(StaffAccess, { require: () => Effect.void }),
    Layer.mock(ChamberDataCheckReader, {
      find: () => Effect.succeed(found ? Option.some(check) : Option.none()),
    }),
  )

describe('GetChamberDataCheckQuery', () => {
  it.effect('tells which chamber an item checks', () =>
    Effect.gen(function* () {
      expect(yield* GetChamberDataCheckQuery.execute(input)).toEqual(check)
    }).pipe(Effect.provide(world(true))),
  )

  it.effect('refuses an item that checks none', () =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(GetChamberDataCheckQuery.execute(input))

      expect(refused).toEqual(new WorkItemNotFound())
    }).pipe(Effect.provide(world(false))),
  )
})
